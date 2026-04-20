import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import { generateToken, authMiddleware, AuthRequest } from "./auth.js";
import bcrypt from "bcryptjs";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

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

    res.json({ auctions: (rows as any[]).map(auctionToResponse) });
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

app.post("/api/auctions/:id/bids", async (req, res) => {
  const { amount, personId } = req.body;
  const auctionId = Number(req.params.id);

  if (!amount || !personId) {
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

app.listen(port, () => {
  console.log(`Backend API running at http://localhost:${port}`);
});
