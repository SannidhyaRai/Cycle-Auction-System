import { TRUST_PROXY } from "./env.js";
import express, { Response } from "express";
import { dbReady, pool } from "./db.js";
import { adminMiddleware, authMiddleware, AuthRequest, generateToken, optionalAuthMiddleware } from "./auth.js";
import { closeAuction, startAuctionCloser } from "./auctionCloser.js";
import { asyncHandler, errorHandler } from "./errors.js";
import { cycleTitle, formatRupees } from "./format.js";
import {
  bidSchema,
  complaintSchema,
  complaintUpdateSchema,
  idSchema,
  listingSchema,
  loginSchema,
  registerSchema,
} from "./validation.js";
import { corsPolicy, loginLimiters, registerLimiter, securityHeaders } from "./security.js";
import { deleteImages, MAX_PHOTOS, saveImages, upload, UPLOAD_DIR } from "./uploads.js";
import bcrypt from "bcryptjs";

const app = express();
app.set("trust proxy", TRUST_PROXY);
app.use(securityHeaders);
app.use(corsPolicy);
app.use(express.json());

app.use("/uploads", express.static(UPLOAD_DIR, { index: false }));

const port = Number(process.env.PORT || 4000);
const ACTIVE_COMPLAINT_STATUSES = ["OPEN", "UNDER_REVIEW"];
const PUBLIC_BACKEND_URL = (process.env.PUBLIC_BACKEND_URL || `http://localhost:${port}`).replace(/\/$/, "");
const MIN_BID_INCREMENT = 100;

const toPublicUploadUrl = (photoUrl?: string | null) => {
  if (!photoUrl) return null;
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
  const filename = String(photoUrl).replace(/^\/?uploads\//, "");
  return `${PUBLIC_BACKEND_URL}/uploads/${filename}`;
};

const auctionToResponse = (row: any) => {
  const currentBid = Number(row.current_bid ?? row.min_bid ?? 0);
  const endTime = new Date(row.end_time);
  const now = new Date();
  const remainingMs = Math.max(0, endTime.getTime() - now.getTime());
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const isEnded = remainingMs === 0 || !!row.ended_at;

  return {
    id: String(row.auction_id),
    cycleId: Number(row.cycleId ?? 0),
    title: cycleTitle(row),
    brand: row.brand ?? "Unknown Brand",
    year: row.model_year ?? null,
    category: row.category ?? "Unknown category",
    condition: row.cycle_condition ?? null,
    seller: row.sellerName ?? "Seller",
    sellerInitial: row.sellerName ? String(row.sellerName).trim().charAt(0).toUpperCase() : "S",
    winnerId: row.winner_id ?? null,
    winnerName: row.winnerName ?? null,
    endTime: row.end_time,
    timeLeft: `${hours}h ${minutes}m`,
    currentBid,
    baseBid: Number(row.min_bid ?? 0),
    bids: Number(row.bidCount ?? 0),
    description: row.description ?? "No description available.",
    endingSoon: !isEnded && remainingMs < 3600000,
    ended: isEnded,
    endedAt: row.ended_at ?? null,
    image: toPublicUploadUrl(row.photo) ?? "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop",
    specs: {
      frame: row.frame_size ?? "Standard",
      gears: row.gear_count ?? "Unknown",
      brakes: row.brake_type ?? "Unknown",
      wheel: row.frame_size ?? "Standard",
      weight: row.weight ? `${row.weight} kg` : null,
      colour: row.colour ?? "Unknown",
    },
  };
};

const getHighestBidder = async (auctionId: number) => {
  const [rows] = await pool.query(
    `SELECT b.amount, b.bid_time, s.student_id, s.name
     FROM bids b
     JOIN student s ON s.student_id = b.bidder_id
     WHERE b.auction_id = ?
     ORDER BY b.amount DESC, b.bid_time ASC
     LIMIT 1`,
    [auctionId],
  );
  return (rows as any[])[0] ?? null;
};

const serializeComplaint = (row: any) => ({
  id: Number(row.complaint_id),
  createdAt: row.createdAt ?? null,
  description: row.description,
  status: row.status,
  adminResponse: row.admin_response ?? "",
  resolvedAt: row.resolved_at ?? null,
  auctionId: Number(row.auction_id),
  auctionTitle: cycleTitle(row),
  reporter: row.reporterName ?? "Unknown",
  reporterEmail: row.reporterEmail ?? "",
  resolvedBy: row.resolvedByName ?? null,
});

const serializeNotification = (row: any) => ({
  id: Number(row.notification_id),
  title: row.title,
  message: row.message,
  type: row.type,
  isRead: Boolean(row.is_read),
  createdAt: row.created_at,
  auctionId: row.auction_id ? Number(row.auction_id) : null,
  complaintId: row.complaint_id ? Number(row.complaint_id) : null,
});

const createNotification = async (
  studentId: string,
  title: string,
  message: string,
  type: string,
  auctionId?: number | null,
  complaintId?: number | null,
) => {
  await pool.query(
    `INSERT INTO notifications (title, message, type, student_id, auction_id, complaint_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [title, message, type, studentId, auctionId ?? null, complaintId ?? null],
  );
};

const bidToResponse = (row: any) => {
  const bidTime = new Date(row.bid_time);
  const now = new Date();
  const diffMs = now.getTime() - bidTime.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const time = hours >= 1 ? `${hours}h ago` : `${minutes}m ago`;

  return {
    name: row.bidderName ?? "Anonymous",
    amount: Number(row.amount),
    time,
  };
};

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/stats", asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM student) AS students,
            COALESCE(SUM(ended_at IS NULL AND end_time > ?), 0) AS liveAuctions,
            COUNT(winner_id) AS auctionsWon,
            COALESCE(SUM(IF(winner_id IS NULL, 0, current_bid)), 0) AS winningBidsTotal
     FROM auction`,
    [new Date()],
  );
  const { students, liveAuctions, auctionsWon, winningBidsTotal } = (rows as any[])[0];

  res.json({
    students: Number(students),
    liveAuctions: Number(liveAuctions),
    auctionsWon: Number(auctionsWon),
    winningBidsTotal: Number(winningBidsTotal),
  });
}));

app.get("/api/auctions", asyncHandler(async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.auction_id, a.start_time, a.end_time, a.ended_at, a.current_bid, a.min_bid, c.cycle_id AS cycleId, c.owner_id,
              c.title, c.brand, c.model, c.category, c.cycle_condition, c.model_year, c.colour, c.gear_count, c.brake_type, c.frame_size, c.weight, c.description,
              s.name AS sellerName, COUNT(b.bid_id) AS bidCount,
              a.winner_id, winner.name AS winnerName
       FROM auction a
       JOIN cycle c ON a.cycle_id = c.cycle_id
       JOIN student s ON c.owner_id = s.student_id
       LEFT JOIN student winner ON winner.student_id = a.winner_id
       LEFT JOIN bids b ON b.auction_id = a.auction_id
       GROUP BY a.auction_id`,
    );

    const auctions = await Promise.all((rows as any[]).map(async (row) => {
      const auction = auctionToResponse(row);
      try {
        const cycleId = row.cycleId;
        const [photos] = await pool.query(
          "SELECT photo_url FROM cycle_photos WHERE cycle_id = ? ORDER BY photo_id LIMIT 1",
          [cycleId]
        );
        if (photos && (photos as any[]).length > 0) {
          const photoUrl = (photos as any[])[0].photo_url;
          (auction as any).photo = photoUrl;
          (auction as any).image = toPublicUploadUrl(photoUrl);
        } else {
          (auction as any).image = "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800";
        }
      } catch (photoErr) {
        console.error("[AUCTIONS] Photo query error:", photoErr);
        (auction as any).image = "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800";
      }
      return auction;
    }));

    res.json({ auctions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch auctions" });
  }
}));

app.get("/api/auctions/:id", optionalAuthMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const auctionId = idSchema.parse(req.params.id);

  try {
    const [rows] = await pool.query(
      `SELECT a.auction_id, a.start_time, a.end_time, a.ended_at, a.current_bid, a.min_bid, c.cycle_id AS cycleId, c.owner_id,
              c.title, c.brand, c.model, c.category, c.cycle_condition, c.model_year, c.colour, c.gear_count, c.brake_type, c.frame_size, c.weight, c.description,
              s.name AS sellerName, COUNT(b.bid_id) AS bidCount, a.winner_id, winner.name AS winnerName
       FROM auction a
       JOIN cycle c ON a.cycle_id = c.cycle_id
       JOIN student s ON c.owner_id = s.student_id
       LEFT JOIN student winner ON winner.student_id = a.winner_id
       LEFT JOIN bids b ON b.auction_id = a.auction_id
       WHERE a.auction_id = ?
       GROUP BY a.auction_id`,
      [auctionId],
    );

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const auction = auctionToResponse((rows as any[])[0]);

    try {
      const [photos] = await pool.query(
        "SELECT photo_url FROM cycle_photos WHERE cycle_id = ? ORDER BY photo_id",
        [auction.cycleId]
      );
      const photoUrls = (photos as any[]).map(p => p.photo_url);
      (auction as any).photos = photoUrls.map((photoUrl) => toPublicUploadUrl(photoUrl));
      if (photoUrls.length > 0) {
        (auction as any).photo = photoUrls[0];
        (auction as any).image = toPublicUploadUrl(photoUrls[0]);
      }
    } catch (photoErr) {
      console.error("[AUCTION-DETAIL] Photo query error:", photoErr);
      (auction as any).photos = [];
    }

    const [bids] = await pool.query(
      `SELECT b.amount, b.bid_time, s.name AS bidderName
       FROM bids b
       JOIN student s ON b.bidder_id = s.student_id
       WHERE b.auction_id = ?
       ORDER BY b.bid_time DESC
       LIMIT 5`,
      [auctionId],
    );

    res.json({
      auction: { ...auction, isOwner: req.studentId === (rows as any[])[0].owner_id },
      bidders: (bids as any[]).map(bidToResponse),
      serverTime: new Date(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch auction details" });
  }
}));

app.post("/api/auctions/:id/bids", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;
  const auctionId = idSchema.parse(req.params.id);
  const { amount: bidAmount } = bidSchema.parse(req.body);

  const connection = await pool.getConnection();
  try {
    // Start the transaction BEFORE reading the current bid
    await connection.beginTransaction();

    // The 'FOR UPDATE' flag locks this specific row until we commit or rollback
    const [rows] = await connection.query(
      `SELECT a.current_bid, a.min_bid, a.end_time, a.ended_at, c.owner_id
       FROM auction a
       JOIN cycle c ON c.cycle_id = a.cycle_id
       WHERE a.auction_id = ?
       FOR UPDATE OF a`,
      [auctionId]
    );

    if ((rows as any[]).length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Auction not found" });
    }

    const auction = (rows as any[])[0];
    if (auction.owner_id === studentId) {
      await connection.rollback();
      return res.status(403).json({ message: "You cannot bid on your own cycle" });
    }

    const hasEnded = !!auction.ended_at || new Date(auction.end_time).getTime() <= Date.now();
    
    if (hasEnded) {
      await connection.rollback();
      return res.status(400).json({ message: "This auction has already ended" });
    }

    const currentBid = Number(auction.current_bid ?? auction.min_bid ?? 0);
    const minRequired = Math.max(Math.ceil(currentBid + MIN_BID_INCREMENT), Number(auction.min_bid ?? 0));

    if (bidAmount < minRequired) {
      await connection.rollback();
      return res.status(400).json({ message: `Bid must be at least ${formatRupees(minRequired)}` });
    }

    // Now we can safely insert and update, knowing nobody else changed the current_bid
    await connection.query(
      'INSERT INTO bids (amount, bidder_id, auction_id) VALUES (?, ?, ?)',
      [bidAmount, studentId, auctionId]
    );
    await connection.query(
      'UPDATE auction SET current_bid = ? WHERE auction_id = ?',
      [bidAmount, auctionId]
    );
    
    await connection.commit();
    res.json({ success: true, currentBid: bidAmount, bid: { name: "You", amount: bidAmount, time: "Just now" } });

  } catch (error) {
    await connection.rollback();
    console.error("[BIDDING ERROR]:", error);
    res.status(500).json({ message: "Unable to place bid" });
  } finally {
    connection.release();
  }
}));

app.post("/api/auctions/:id/complaints", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;
  const auctionId = idSchema.parse(req.params.id);
  const { description } = complaintSchema.parse(req.body);

  try {
    const [auctionRows] = await pool.query(
      "SELECT auction_id FROM auction WHERE auction_id = ?",
      [auctionId],
    );

    if ((auctionRows as any[]).length === 0) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const [result] = await pool.query(
      "INSERT INTO complaints (description, status, auction_id, student_id) VALUES (?, 'OPEN', ?, ?)",
      [description, auctionId, studentId],
    );

    const complaintId = (result as any).insertId;

    const [adminRows] = await pool.query(
      "SELECT student_id FROM student WHERE is_admin = 1"
    );
    for (const admin of (adminRows as any[])) {
      await pool.query(
        `INSERT INTO notifications (title, message, type, student_id, auction_id, complaint_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ["New complaint filed", description, "COMPLAINT_NEW", admin.student_id, auctionId, complaintId],
      );
    }

    res.status(201).json({
      success: true,
      complaintId,
      message: "Complaint submitted successfully",
    });
  } catch (error) {
    console.error("[COMPLAINTS] Create error:", error);
    res.status(500).json({ message: "Unable to submit complaint" });
  }
}));

app.post("/api/register", registerLimiter, asyncHandler(async (req, res) => {
  const { name, email, contact, password, rollNumber, branch, year, hostel } = registerSchema.parse(req.body);

  try {
    const [existing] = await pool.query(
      "SELECT student_id FROM student WHERE email = ?",
      [email]
    );

    if ((existing as any[]).length > 0) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      `INSERT INTO student (student_id, name, email, contact_number, password_hash, branch, year, hostel)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [rollNumber, name, email, contact, hashedPassword, branch, year, hostel]
    );

    const [userRows] = await pool.query(
      "SELECT student_id AS id, name, email, contact_number AS Contact, branch, year, hostel, is_admin AS isAdmin FROM student WHERE student_id = ?",
      [rollNumber]
    );

    const user = (userRows as any[])[0];
    const role = user.isAdmin ? "admin" : "student";
    const token = generateToken(rollNumber, role);

    res.json({
      success: true,
      message: "Registration successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        contact: user.Contact,
        rollNumber: user.id,
        branch: user.branch,
        year: user.year,
        hostel: user.hostel,
        role,
        isAdmin: role === "admin",
      },
      token,
    });
  } catch (error) {
    console.error("[REGISTER] Error:", error);
    res.status(500).json({ message: "Registration failed" });
  }
}));

app.post("/api/login", loginLimiters, asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  try {
    const [rows] = await pool.query(
      `SELECT student_id AS id, name, email, contact_number AS Contact, password_hash,
              branch, year, hostel, is_admin AS isAdmin
       FROM student
       WHERE email = ?`,
      [email]
    );

    if ((rows as any[]).length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = (rows as any[])[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const role = user.isAdmin ? "admin" : "student";
    const token = generateToken(user.id, role);

    res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        contact: user.Contact,
        rollNumber: user.id,
        branch: user.branch,
        year: user.year,
        hostel: user.hostel,
        role,
        isAdmin: role === "admin",
      },
      token,
    });
  } catch (error) {
    console.error("[LOGIN] Error:", error);
    res.status(500).json({ message: "Login failed" });
  }
}));

app.post("/api/upload", authMiddleware, upload.single("photo"), asyncHandler(async (req: AuthRequest, res: Response) => {
  const file = (req as any).file;
  if (!file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const [url] = await saveImages([file]);
  const filename = url.replace("/uploads/", "");

  res.json({ success: true, url, filename });
}));

app.post("/api/list-cycle", authMiddleware, upload.array("photos", MAX_PHOTOS), asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;

  const { title, brand, model, year, category, condition, color, wheel, gears, brakes, weight, description, basePrice, duration } = listingSchema.parse(req.body);
  const files = ((req as any).files ?? []) as { buffer: Buffer }[];

  if (files.length === 0) {
    return res.status(400).json({ message: "At least one photo required" });
  }

  const photoUrls = await saveImages(files);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [cycleResult] = await connection.query(
      `INSERT INTO cycle (title, brand, model, category, cycle_condition, model_year, colour, gear_count, brake_type, frame_size, weight, description, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, brand, model, category, condition, year, color, gears, brakes, wheel, weight, description, studentId]
    );

    const cycleId = (cycleResult as any).insertId;

    for (const url of photoUrls) {
      await connection.query(
        "INSERT INTO cycle_photos (cycle_id, photo_url) VALUES (?, ?)",
        [cycleId, url]
      );
    }

    const now = new Date();
    const endTime = new Date(now.getTime() + duration * 60 * 60 * 1000);

    const [auctionResult] = await connection.query(
      "INSERT INTO auction (start_time, end_time, current_bid, min_bid, cycle_id) VALUES (?, ?, ?, ?, ?)",
      [now, endTime, basePrice, basePrice, cycleId]
    );

    const auctionId = (auctionResult as any).insertId;

    await connection.commit();

    res.json({
      success: true,
      auctionId,
      cycleId,
      message: "Listing published successfully"
    });
  } catch (error) {
    await connection.rollback();
    await deleteImages(photoUrls);
    console.error("[LIST-CYCLE] Error:", error);
    res.status(500).json({ message: "Failed to create listing" });
  } finally {
    connection.release();
  }
}));

app.get("/api/profile", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;

  try {
    const [rows] = await pool.query(
      `SELECT student_id AS id, name, email, contact_number AS Contact, branch, year, hostel, is_admin AS isAdmin
       FROM student
       WHERE student_id = ?`,
      [studentId]
    );

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = (rows as any[])[0];

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        contact: user.Contact,
        rollNumber: user.id,
        branch: user.branch,
        year: user.year,
        hostel: user.hostel,
        role: req.userRole || "student",
        isAdmin: req.userRole === "admin",
      },
    });
  } catch (error) {
    console.error("[PROFILE] Error:", error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
}));

app.get("/api/notifications", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT notification_id, created_at, title, message, type, is_read, auction_id, complaint_id
       FROM notifications
       WHERE student_id = ?
       ORDER BY created_at DESC, notification_id DESC`,
      [req.studentId],
    );

    res.json({
      notifications: (rows as any[]).map(serializeNotification),
      unreadCount: (rows as any[]).filter((row) => !row.is_read).length,
    });
  } catch (error) {
    console.error("[NOTIFICATIONS] Fetch error:", error);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
}));

app.patch("/api/notifications/:id/read", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const notificationId = idSchema.parse(req.params.id);

  try {
    await pool.query(
      "UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND student_id = ?",
      [notificationId, req.studentId],
    );

    res.json({ success: true });
  } catch (error) {
    console.error("[NOTIFICATIONS] Read error:", error);
    res.status(500).json({ message: "Failed to mark notification as read" });
  }
}));

app.patch("/api/notifications/read-all", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(
      "UPDATE notifications SET is_read = 1 WHERE student_id = ? AND is_read = 0",
      [req.studentId],
    );

    res.json({ success: true });
  } catch (error) {
    console.error("[NOTIFICATIONS] Read-all error:", error);
    res.status(500).json({ message: "Failed to mark notifications as read" });
  }
}));

app.get("/api/admin/auctions", authMiddleware, adminMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.auction_id, a.start_time, a.end_time, a.current_bid, a.min_bid, a.ended_at,
              c.title, c.brand, c.model, s.name AS sellerName,
              COUNT(DISTINCT b.bid_id) AS bidCount,
              COUNT(DISTINCT cmp.complaint_id) AS complaintCount
       FROM auction a
       JOIN cycle c ON c.cycle_id = a.cycle_id
       JOIN student s ON c.owner_id = s.student_id
       LEFT JOIN bids b ON b.auction_id = a.auction_id
       LEFT JOIN complaints cmp ON cmp.auction_id = a.auction_id
       GROUP BY a.auction_id
       ORDER BY a.end_time ASC`,
    );

    const auctions = await Promise.all(
      (rows as any[]).map(async (row) => {
        const highestBidder = await getHighestBidder(Number(row.auction_id));
        const ended = !!row.ended_at || new Date(row.end_time).getTime() <= Date.now();

        return {
          id: Number(row.auction_id),
          title: cycleTitle(row),
          seller: row.sellerName ?? "Seller",
          currentBid: Number(row.current_bid ?? row.min_bid ?? 0),
          minBid: Number(row.min_bid ?? 0),
          endTime: row.end_time,
          ended,
          endedAt: row.ended_at ?? null,
          bids: Number(row.bidCount ?? 0),
          complaintCount: Number(row.complaintCount ?? 0),
          highestBidder: highestBidder
            ? {
                id: highestBidder.student_id,
                name: highestBidder.name,
                amount: Number(highestBidder.amount),
              }
            : null,
        };
      }),
    );

    res.json({ auctions });
  } catch (error) {
    console.error("[ADMIN] Auctions error:", error);
    res.status(500).json({ message: "Failed to fetch admin auctions" });
  }
}));

app.post("/api/admin/auctions/:id/end", authMiddleware, adminMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const auctionId = idSchema.parse(req.params.id);
  const closed = await closeAuction(auctionId, req.studentId!);

  res.json({
    success: true,
    message: "Auction ended successfully",
    auction: { id: auctionId, ...closed },
  });
}));

app.get("/api/admin/complaints", authMiddleware, adminMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT cmp.complaint_id, NULL AS createdAt, cmp.description, cmp.status, cmp.admin_response,
              cmp.resolved_at, cmp.auction_id,
              reporter.name AS reporterName, reporter.email AS reporterEmail,
              resolver.name AS resolvedByName,
              c.title, c.brand, c.model
       FROM complaints cmp
       JOIN student reporter ON reporter.student_id = cmp.student_id
       JOIN auction a ON a.auction_id = cmp.auction_id
       JOIN cycle c ON c.cycle_id = a.cycle_id
       LEFT JOIN student resolver ON resolver.student_id = cmp.resolved_by
       ORDER BY FIELD(cmp.status, 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'), cmp.complaint_id DESC`,
    );

    res.json({ complaints: (rows as any[]).map(serializeComplaint) });
  } catch (error) {
    console.error("[ADMIN] Complaints error:", error);
    res.status(500).json({ message: "Failed to fetch complaints" });
  }
}));

app.patch("/api/admin/complaints/:id", authMiddleware, adminMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const complaintId = idSchema.parse(req.params.id);
  const adminId = req.studentId;
  const { status, adminResponse } = complaintUpdateSchema.parse(req.body);

  if ((status === "RESOLVED" || status === "DISMISSED") && !adminResponse) {
    return res.status(400).json({ message: "Admin response is required when closing a complaint" });
  }

  try {
    const [rows] = await pool.query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaintId],
    );

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    const isClosed = !ACTIVE_COMPLAINT_STATUSES.includes(status);
    const [complaintRows] = await pool.query(
      `SELECT cmp.student_id, cmp.auction_id, c.title, c.brand, c.model
       FROM complaints cmp
       JOIN auction a ON a.auction_id = cmp.auction_id
       JOIN cycle c ON c.cycle_id = a.cycle_id
       WHERE cmp.complaint_id = ?`,
      [complaintId],
    );

    await pool.query(
      `UPDATE complaints
       SET status = ?, admin_response = ?, resolved_at = ?, resolved_by = ?
       WHERE complaint_id = ?`,
      [status, adminResponse, isClosed ? new Date() : null, isClosed ? adminId : null, complaintId],
    );

    const complaint = (complaintRows as any[])[0];
    if (complaint) {
      const auctionTitle = cycleTitle(complaint);
      const statusLabel = status.replace("_", " ");
      const message = adminResponse
        ? `Your complaint for ${auctionTitle} is now ${statusLabel}. Admin response: ${adminResponse}`
        : `Your complaint for ${auctionTitle} is now ${statusLabel}.`;

      await createNotification(
        complaint.student_id,
        "Complaint updated",
        message,
        "COMPLAINT_UPDATED",
        Number(complaint.auction_id),
        complaintId,
      );
    }

    res.json({
      success: true,
      message: "Complaint updated successfully",
    });
  } catch (error) {
    console.error("[ADMIN] Complaint update error:", error);
    res.status(500).json({ message: "Failed to update complaint" });
  }
}));

app.get("/api/my-bids", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;

  try {
    const [rows] = await pool.query(
      `SELECT b.bid_id, b.amount, b.bid_time, a.auction_id, a.current_bid, a.end_time,
              c.title, c.brand, c.model, s.name AS sellerName, a.winner_id, a.ended_at
       FROM bids b
       JOIN auction a ON b.auction_id = a.auction_id
       JOIN cycle c ON a.cycle_id = c.cycle_id
       JOIN student s ON c.owner_id = s.student_id
       WHERE b.bidder_id = ?
       ORDER BY b.bid_time DESC`,
      [studentId]
    );

    const bids = (rows as any[]).map(row => ({
      bidId: row.bid_id,
      amount: Number(row.amount),
      bidTime: row.bid_time,
      auctionId: row.auction_id,
      currentBid: Number(row.current_bid),
      endTime: row.end_time,
      cycleTitle: cycleTitle(row),
      sellerName: row.sellerName,
      isWinning: Number(row.amount) === Number(row.current_bid),
      hasEnded: !!row.ended_at || new Date(row.end_time).getTime() <= Date.now(),
      isWinner: row.winner_id ? row.winner_id === studentId : false,
    }));

    res.json({ bids, count: bids.length });
  } catch (error) {
    console.error("[MY-BIDS] Error:", error);
    res.status(500).json({ message: "Failed to fetch bids" });
  }
}));

app.get("/api/my-listings", authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const studentId = req.studentId;

  try {
    const [rows] = await pool.query(
      `SELECT c.cycle_id, c.title, c.brand, c.model, c.cycle_condition, c.model_year, c.colour, c.description,
              a.auction_id, a.current_bid, a.min_bid, a.end_time, a.start_time, a.ended_at, a.winner_id,
              COUNT(b.bid_id) AS bidCount
       FROM cycle c
       LEFT JOIN auction a ON c.cycle_id = a.cycle_id
       LEFT JOIN bids b ON b.auction_id = a.auction_id
       WHERE c.owner_id = ?
       GROUP BY c.cycle_id, a.auction_id
       ORDER BY a.start_time DESC`,
      [studentId]
    );

    const listings = await Promise.all((rows as any[]).map(async (row) => {
      let winnerName: string | null = null;
      if (row.winner_id) {
        const [winnerRows] = await pool.query(
          "SELECT name FROM student WHERE student_id = ?",
          [row.winner_id],
        );
        winnerName = (winnerRows as any[])[0]?.name ?? null;
      }

      return {
        cycleId: row.cycle_id,
        title: cycleTitle(row),
        year: row.model_year,
        condition: row.cycle_condition,
        colour: row.colour,
        description: row.description,
        auctionId: row.auction_id || null,
        currentBid: Number(row.current_bid || 0),
        minBid: Number(row.min_bid || 0),
        endTime: row.end_time ?? null,
        bidCount: Number(row.bidCount || 0),
        hasAuction: !!row.auction_id,
        hasEnded: !!row.ended_at || (row.end_time ? new Date(row.end_time).getTime() <= Date.now() : false),
        winnerName,
      };
    }));

    res.json({ listings, count: listings.length });
  } catch (error) {
    console.error("[MY-LISTINGS] Error:", error);
    res.status(500).json({ message: "Failed to fetch listings" });
  }
}));

app.use(errorHandler);

app.listen(port, () => {
  console.log(`Backend API running at http://localhost:${port}`);
});

dbReady.then(startAuctionCloser);
