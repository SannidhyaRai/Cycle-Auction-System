import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import { generateToken, authMiddleware, AuthRequest } from "./auth.js";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `cycle-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  }
});

const port = Number(process.env.PORT || 4000);

const auctionToResponse = (row: any) => {
  const currentBid = row.current_bid ?? row.min_bid ?? 0;
  const endTime = new Date(row.end_time);
  const now = new Date();
  const remainingMs = Math.max(0, endTime.getTime() - now.getTime());
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    id: String(row.auction_id),
    cycleId: Number(row.cycleId ?? 0),
    title: `${row.Brand ?? "Bike"} ${row.Model ?? ""}`.trim(),
    brand: row.Brand ?? "Unknown",
    year: row.Age ? new Date().getFullYear() - row.Age : new Date().getFullYear(),
    category: row.Auctioncol ?? "City",
    condition: row.Age === 0 ? "New" : row.Age === 1 ? "Like New" : "Good",
    seller: row.sellerName ?? "Seller",
    sellerInitial: row.sellerName ? String(row.sellerName).trim().charAt(0).toUpperCase() : "S",
    timeLeft: `${hours}h ${minutes}m`,
    currentBid,
    baseBid: Number(row.min_bid ?? 0),
    bids: Number(row.bidCount ?? 0),
    watching: 10 + (Number(row.auction_id) % 6) * 8,
    description: row.description ?? "No description available.",
    endingSoon: remainingMs < 3600000,
    image: row.photo ? `/uploads/${String(row.photo).replace('/uploads/', '')}` : "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop",
    specs: {
      frame: row.frame_size ?? "Standard",
      gears: row.gear_count ?? "Unknown",
      brakes: row.break_type ?? "Unknown",
      wheel: row.frame_size ?? "Standard",
      weight: row.Age ? `${12 + row.Age * 0.4} kg` : "12.5 kg",
      color: row.Colour ?? "Unknown",
    },
  };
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

app.get("/api/auctions", async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT a.auction_id, a.Start_time, a.end_time, a.current_bid, a.min_bid, a.Auctioncol, c.`Cycle ID` AS cycleId, c.Brand, c.Model, c.Age, c.Colour, c.gear_count, c.break_type, c.frame_size, c.description, p.Name AS sellerName, COUNT(b.bid_id) AS bidCount '
      + 'FROM Auction a '
      + 'JOIN Cycle c ON a.`Cycle_Cycle ID` = c.`Cycle ID` '
      + 'JOIN Person p ON c.`Person_Persson id` = p.`Persson id` '
      + 'LEFT JOIN Bids b ON b.`Auction_auction_id` = a.auction_id '
      + 'GROUP BY a.auction_id',
    );

    const auctions = await Promise.all((rows as any[]).map(async (row) => {
      const auction = auctionToResponse(row);
      try {
        const cycleId = row.cycleId || row["Cycle ID"];
        const [photos] = await pool.query(
          "SELECT photo_url FROM Cycle_Photos WHERE `Cycle_Cycle ID` = ? ORDER BY photo_id LIMIT 1",
          [cycleId]
        );
        if (photos && (photos as any[]).length > 0) {
          const photoUrl = (photos as any[])[0].photo_url;
          auction.photo = photoUrl;
          auction.image = `http://localhost:4000/uploads/${String(photoUrl).replace('/uploads/', '')}`;
        } else {
          auction.image = "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800";
        }
      } catch (photoErr) {
        console.error("[AUCTIONS] Photo query error:", photoErr);
        auction.image = "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800";
      }
      return auction;
    }));

    res.json({ auctions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch auctions" });
  }
});

app.get("/api/auctions/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT a.auction_id, a.Start_time, a.end_time, a.current_bid, a.min_bid, a.Auctioncol, c.`Cycle ID` AS cycleId, c.Brand, c.Model, c.Age, c.Colour, c.gear_count, c.break_type, c.frame_size, c.description, p.Name AS sellerName, COUNT(b.bid_id) AS bidCount '
      + 'FROM Auction a '
      + 'JOIN Cycle c ON a.`Cycle_Cycle ID` = c.`Cycle ID` '
      + 'JOIN Person p ON c.`Person_Persson id` = p.`Persson id` '
      + 'LEFT JOIN Bids b ON b.`Auction_auction_id` = a.auction_id '
      + 'WHERE a.auction_id = ? '
      + 'GROUP BY a.auction_id',
      [req.params.id],
    );

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const auction = auctionToResponse((rows as any[])[0]);
    
    try {
      const [photos] = await pool.query(
        "SELECT photo_url FROM Cycle_Photos WHERE `Cycle_Cycle ID` = ? ORDER BY photo_id",
        [auction.cycleId]
      );
      auction.photos = (photos as any[]).map(p => p.photo_url);
    } catch (photoErr) {
      console.error("[AUCTION-DETAIL] Photo query error:", photoErr);
      auction.photos = [];
    }

    const [bids] = await pool.query(
      'SELECT b.amount, b.bid_time, p.Name AS bidderName '
      + 'FROM Bids b '
      + 'JOIN Person p ON b.`Person_Persson id` = p.`Persson id` '
      + 'WHERE b.`Auction_auction_id` = ? '
      + 'ORDER BY b.bid_time DESC '
      + 'LIMIT 5',
      [req.params.id],
    );

    res.json({ auction, bidders: (bids as any[]).map(bidToResponse) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch auction details" });
  }
});

app.post("/api/auctions/:id/bids", authMiddleware, async (req: AuthRequest, res: Response) => {
  const personId = req.userId;
  const auctionId = Number(req.params.id);
  const { amount } = req.body;

  if (!amount) {
    return res.status(400).json({ message: "personId and amount are required" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT current_bid, min_bid FROM Auction WHERE auction_id = ?`,
      [auctionId],
    );

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const auction = (rows as any[])[0];
    const currentBid = Number(auction.current_bid ?? auction.min_bid ?? 0);
    const minRequired = Math.max(currentBid + 100, Number(auction.min_bid ?? 0));

    if (Number(amount) < minRequired) {
      return res.status(400).json({ message: `Bid must be at least ₹${minRequired.toLocaleString()}` });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query('INSERT INTO Bids (amount, `Person_Persson id`, `Auction_auction_id`) VALUES (?, ?, ?)', [amount, personId, auctionId]);
      await connection.query('UPDATE Auction SET current_bid = ? WHERE auction_id = ?', [amount, auctionId]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    res.json({ success: true, currentBid: Number(amount), bid: { name: "You", amount: Number(amount), time: "Just now" } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to place bid" });
  }
});

app.post("/api/register", async (req, res) => {
  const { name, email, contact, password, rollNumber, branch, year, hostel } = req.body;

  if (!name || !email || !contact || !password || !rollNumber || !branch || !year) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (!email.endsWith("@snu.edu.in")) {
    return res.status(400).json({ message: "Only @snu.edu.in emails are allowed" });
  }

  console.log("[REGISTER] Starting registration for:", email);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      "SELECT `Persson id` FROM Person WHERE Email = ?",
      [email]
    );

    if ((existing as any[]).length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("[REGISTER] Query: INSERT INTO Person (`Name`, `Email`, `Contact number`, `PasswordHash`) VALUES (?, ?, ?, ?)");
    console.log("[REGISTER] Params:", { name, email, contact });
    const [personResult] = await connection.query(
      "INSERT INTO Person (`Name`, `Email`, `Contact number`, `PasswordHash`) VALUES (?, ?, ?, ?)",
      [name, email, contact, hashedPassword]
    );
    console.log("[REGISTER] Person insert result:", personResult);
    const personId = (personResult as any).insertId;
    console.log("[REGISTER] Inserted Person with ID:", personId);

    console.log("[REGISTER] Inserting into Student table...");
    console.log("[REGISTER] Query: INSERT INTO Student (`student id`, `Person_Persson id`, `Branch`, `Year`, `Hostel`) VALUES (?, ?, ?, ?, ?)");
    console.log("[REGISTER] Student Params:", { personId, rollNumber, branch, year, hostel });
    try {
      await connection.query(
        "INSERT INTO Student (`student id`, `Person_Persson id`, `Branch`, `Year`, `Hostel`) VALUES (?, ?, ?, ?, ?)",
        [rollNumber, personId, branch, year, hostel || null]
      );
      console.log("[REGISTER] Inserted Student record");
    } catch (studentError: any) {
      console.error("[REGISTER] Student insert error:", studentError.message);
      throw studentError;
    }

    await connection.commit();
    console.log("[REGISTER] Transaction committed successfully");

    const token = generateToken(personId, "student");

    res.json({
      success: true,
      message: "Registration successful",
      user: { id: personId, name, email, rollNumber, branch, year, hostel },
      token,
    });
  } catch (error) {
    console.error("[REGISTER] Error:", error);
    await connection.rollback();
    res.status(500).json({ message: "Registration failed" });
  } finally {
    connection.release();
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  if (!email.endsWith("@snu.edu.in")) {
    return res.status(400).json({ message: "Only @snu.edu.in emails are allowed" });
  }

  console.log("[LOGIN] Attempt for:", email);

  try {
    const query = "SELECT p.`Persson id` AS id, p.Name, p.Email, p.`Contact number` AS Contact, p.PasswordHash, s.`student id` AS Roll_No, s.`Branch`, s.`Year`, s.`Hostel` "
      + "FROM Person p "
      + "JOIN Student s ON p.`Persson id` = s.`Person_Persson id` "
      + "WHERE p.Email = ?";
    console.log("[LOGIN] Query:", query);
    const [rows] = await pool.query(query, [email]);

    if ((rows as any[]).length === 0) {
      console.log("[LOGIN] User not found:", email);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = (rows as any[])[0];
    console.log("[LOGIN] User found:", user.Name);
    const passwordMatch = await bcrypt.compare(password, user.PasswordHash);
    console.log("[LOGIN] Password match:", passwordMatch);

    if (!passwordMatch) {
      console.log("[LOGIN] Invalid password for:", email);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    console.log("[LOGIN] Success for:", email);
    const token = generateToken(user.id, "student");

    res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user.id,
        name: user.Name,
        email: user.Email,
        contact: user.Contact,
        rollNumber: user.Roll_No,
        branch: user.Branch,
        year: user.Year,
        hostel: user.Hostel,
      },
      token,
    });
    console.log("[LOGIN] Response sent:", { name: user.Name, rollNumber: user.Roll_No, branch: user.Branch });
    console.log("[LOGIN] Response sent successfully");
  } catch (error) {
    console.error("[LOGIN] Error:", error);
    res.status(500).json({ message: "Login failed" });
  }
});

app.post("/api/upload", authMiddleware, upload.single("photo"), async (req: AuthRequest, res: Response) => {
  console.log("[UPLOAD] Request received, user:", req.userId);
  
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const filename = req.file.filename;
  const url = `/uploads/${filename}`;
  
  console.log("[UPLOAD] File saved:", filename);
  
  res.json({
    success: true,
    url,
    filename,
  });
});

app.post("/api/list-cycle", authMiddleware, upload.array("photos", 6), async (req: AuthRequest, res: Response) => {
  const personId = req.userId;
  console.log("[LIST-CYCLE] Request received, user:", personId);

  const { title, brand, model, year, category, condition, color, wheel, gears, brakes, weight, description, basePrice, duration } = req.body;
  const photoUrls = req.files ? (req.files as Express.Multer.File[]).map(f => `/uploads/${f.filename}`) : [];

  if (!title || !brand || !year || !category || !condition || !basePrice) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  if (photoUrls.length === 0) {
    return res.status(400).json({ message: "At least one photo required" });
  }

  console.log("[LIST-CYCLE] Data:", { title, brand, category, condition, basePrice, photos: photoUrls.length });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [cycleResult] = await connection.query(
      "INSERT INTO Cycle (Brand, Model, Age, Colour, gear_count, break_type, frame_size, description, `Person_Persson id`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [brand, model || null, year !== "Older" ? parseInt(year) : null, color || null, gears || null, brakes || null, wheel || null, description || null, personId]
    );

    const cycleId = (cycleResult as any).insertId;
    console.log("[LIST-CYCLE] Cycle created, id:", cycleId);

    for (const url of photoUrls) {
      await connection.query(
        "INSERT INTO Cycle_Photos (`Cycle_Cycle ID`, photo_url) VALUES (?, ?)",
        [cycleId, url]
      );
    }
    console.log("[LIST-CYCLE] Photos linked:", photoUrls.length);

    const now = new Date();
    const endTime = new Date(now.getTime() + parseInt(duration || "24") * 60 * 60 * 1000);

    const [auctionResult] = await connection.query(
      "INSERT INTO Auction (Start_time, end_time, current_bid, min_bid, `Cycle_Cycle ID`) VALUES (?, ?, ?, ?, ?)",
      [now, endTime, basePrice, basePrice, cycleId]
    );

    const auctionId = (auctionResult as any).insertId;
    console.log("[LIST-CYCLE] Auction created, id:", auctionId);

    await connection.commit();

    res.json({
      success: true,
      auctionId,
      cycleId,
      message: "Listing published successfully"
    });
  } catch (error) {
    await connection.rollback();
    console.error("[LIST-CYCLE] Error:", error);
    res.status(500).json({ message: "Failed to create listing" });
  } finally {
    connection.release();
  }
});

app.get("/api/profile", authMiddleware, async (req: AuthRequest, res: Response) => {
  const personId = req.userId;

  console.log("[PROFILE] Fetching profile for personId:", personId);

  try {
    const query = "SELECT p.`Persson id` AS id, p.Name, p.Email, p.`Contact number` AS Contact, s.`student id` AS Roll_No, s.`Branch`, s.`Year`, s.`Hostel` "
      + "FROM Person p "
      + "JOIN Student s ON p.`Persson id` = s.`Person_Persson id` "
      + "WHERE p.`Persson id` = ?";
    console.log("[PROFILE] Query:", query);
    const [rows] = await pool.query(query, [personId]);

    if ((rows as any[]).length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = (rows as any[])[0];
    console.log("[PROFILE] Found user:", user.Name);

    res.json({
      user: {
        id: user.id,
        name: user.Name,
        email: user.Email,
        contact: user.Contact,
        rollNumber: user.Roll_No,
        branch: user.Branch,
        year: user.Year,
        hostel: user.Hostel,
      },
    });
    console.log("[PROFILE] Response sent successfully");
  } catch (error) {
    console.error("[PROFILE] Error:", error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
});

app.get("/api/my-bids", authMiddleware, async (req: AuthRequest, res: Response) => {
  const personId = req.userId;
  console.log("[MY-BIDS] Fetching bids for personId:", personId);

  try {
    const query = `
      SELECT b.bid_id, b.amount, b.bid_time, a.auction_id, a.current_bid, a.end_time,
             c.Brand, c.Model, c.Age, p.Name AS sellerName
      FROM Bids b
      JOIN Auction a ON b.Auction_auction_id = a.auction_id
      JOIN Cycle c ON a.Cycle_Cycle ID = c.Cycle ID
      JOIN Person p ON c.Person_Persson id = p.Persson id
      WHERE b.Person_Persson id = ?
      ORDER BY b.bid_time DESC`;
    console.log("[MY-BIDS] Query:", query);
    
    const [rows] = await pool.query(query, [personId]);
    console.log("[MY-BIDS] Found:", (rows as any[]).length, "bids");

    const bids = (rows as any[]).map(row => ({
      bidId: row.bid_id,
      amount: Number(row.amount),
      bidTime: new Date(row.bid_time).toLocaleString(),
      auctionId: row.auction_id,
      currentBid: Number(row.current_bid),
      endTime: new Date(row.end_time).toLocaleString(),
      cycleTitle: `${row.Brand} ${row.Model}`.trim(),
      cycleAge: row.Age,
      sellerName: row.sellerName,
      isWinning: Number(row.amount) === Number(row.current_bid)
    }));

    res.json({ bids, count: bids.length });
  } catch (error) {
    console.error("[MY-BIDS] Error:", error);
    res.status(500).json({ message: "Failed to fetch bids" });
  }
});

app.get("/api/my-listings", authMiddleware, async (req: AuthRequest, res: Response) => {
  const personId = req.userId;
  console.log("[MY-LISTINGS] Fetching listings for personId:", personId);

  try {
    const query = `
      SELECT c.Cycle ID, c.Brand, c.Model, c.Age, c.Colour, c.description,
             a.auction_id, a.current_bid, a.min_bid, a.end_time, a.Start_time,
             COUNT(b.bid_id) AS bidCount
      FROM Cycle c
      LEFT JOIN Auction a ON c.Cycle ID = a.Cycle_Cycle ID
      LEFT JOIN Bids b ON b.Auction_auction_id = a.auction_id
      WHERE c.Person_Persson id = ?
      GROUP BY c.Cycle ID, a.auction_id
      ORDER BY a.Start_time DESC`;
    console.log("[MY-LISTINGS] Query:", query);
    
    const [rows] = await pool.query(query, [personId]);
    console.log("[MY-LISTINGS] Found:", (rows as any[]).length, "listings");

    const listings = (rows as any[]).map(row => ({
      cycleId: row["Cycle ID"],
      brand: row.Brand,
      model: row.Model,
      age: row.Age,
      colour: row.Colour,
      description: row.description,
      auctionId: row.auction_id || null,
      currentBid: Number(row.current_bid || 0),
      minBid: Number(row.min_bid || 0),
      endTime: row.end_time ? new Date(row.end_time).toLocaleString() : null,
      bidCount: Number(row.bidCount || 0),
      hasAuction: !!row.auction_id
    }));

    res.json({ listings, count: listings.length });
  } catch (error) {
    console.error("[MY-LISTINGS] Error:", error);
    res.status(500).json({ message: "Failed to fetch listings" });
  }
});

app.listen(port, () => {
  console.log(`Backend API running at http://localhost:${port}`);
});
