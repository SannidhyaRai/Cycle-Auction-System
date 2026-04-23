import fs from 'fs';
import path from 'path';

const file = path.resolve('src/index.ts');
let code = fs.readFileSync(file, 'utf8');

// auctionToResponse mappings
code = code.replace(
  /const auctionToResponse = \(row: any\) => \{\s+const currentBid = row\.current_bid \?\? row\.min_bid \?\? 0;\s+const endTime = new Date\(row\.end_time\);\s+const now = new Date\(\);\s+const remainingMs = Math\.max\(0, endTime\.getTime\(\) - now\.getTime\(\)\);\s+const hours = Math\.floor\(remainingMs \/ \(1000 \* 60 \* 60\)\);\s+const minutes = Math\.floor\(\(remainingMs % \(1000 \* 60 \* 60\)\) \/ \(1000 \* 60\)\);\s+return \{\s+id: String\(row\.auction_id\),\s+cycleId: Number\(row\.cycleId \?\? 0\),\s+title: `\$\{row\.Brand \?\? "Bike"\} \$\{row\.Model \?\? ""\}`\.trim\(\),\s+brand: row\.Brand \?\? "Unknown",\s+year: row\.Age \? new Date\(\)\.getFullYear\(\) - row\.Age : new Date\(\)\.getFullYear\(\),\s+category: row\.Auctioncol \?\? "City",\s+condition: row\.Age === 0 \? "New" : row\.Age === 1 \? "Like New" : "Good",\s+seller: row\.sellerName \?\? "Seller",\s+sellerInitial: row\.sellerName \? String\(row\.sellerName\)\.trim\(\)\.charAt\(0\)\.toUpperCase\(\) : "S",\s+timeLeft: `\$\{hours\}h \$\{minutes\}m`,\s+currentBid,\s+baseBid: Number\(row\.min_bid \?\? 0\),\s+bids: Number\(row\.bidCount \?\? 0\),\s+watching: 10 \+ \(Number\(row\.auction_id\) % 6\) \* 8,\s+description: row\.description \?\? "No description available\.",\s+endingSoon: remainingMs < 3600000,\s+image: row\.photo \? `\/uploads\/\$\{String\(row\.photo\)\.replace\('\/uploads\/', ''\)\}` : "https:\/\/images\.unsplash\.com\/photo-1571068316344-75bc76f77890\?w=800&auto=format&fit=crop",\s+specs: \{\s+frame: row\.frame_size \?\? "Standard",\s+gears: row\.gear_count \?\? "Unknown",\s+brakes: row\.break_type \?\? "Unknown",\s+wheel: row\.frame_size \?\? "Standard",\s+weight: row\.Age \? `\$\{12 \+ row\.Age \* 0\.4\} kg` : "12\.5 kg",\s+color: row\.Colour \?\? "Unknown",\s+\},\s+\};\s+\};/g,
  `const auctionToResponse = (row: any) => {
  const currentBid = row.current_bid ?? row.min_bid ?? 0;
  const endTime = new Date(row.end_time);
  const now = new Date();
  const remainingMs = Math.max(0, endTime.getTime() - now.getTime());
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    id: String(row.auction_id),
    cycleId: Number(row.cycleId ?? 0),
    title: \`\${row.brand ?? "Bike"} \${row.model ?? ""}\`.trim(),
    brand: row.brand ?? "Unknown",
    year: row.age ? new Date().getFullYear() - row.age : new Date().getFullYear(),
    category: "City",
    condition: row.age === 0 ? "New" : row.age === 1 ? "Like New" : "Good",
    seller: row.sellerName ?? "Seller",
    sellerInitial: row.sellerName ? String(row.sellerName).trim().charAt(0).toUpperCase() : "S",
    timeLeft: \`\${hours}h \${minutes}m\`,
    currentBid,
    baseBid: Number(row.min_bid ?? 0),
    bids: Number(row.bidCount ?? 0),
    watching: 10 + (Number(row.auction_id) % 6) * 8,
    description: row.description ?? "No description available.",
    endingSoon: remainingMs < 3600000,
    image: row.photo ? \`/uploads/\${String(row.photo).replace('/uploads/', '')}\` : "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop",
    specs: {
      frame: row.frame_size ?? "Standard",
      gears: row.gear_count ?? "Unknown",
      brakes: row.brake_type ?? "Unknown",
      wheel: row.frame_size ?? "Standard",
      weight: row.age ? \`\${12 + row.age * 0.4} kg\` : "12.5 kg",
      color: row.colour ?? "Unknown",
    },
  };
};`
);

// GET /api/auctions
code = code.replace(
  /'SELECT a\.auction_id, a\.Start_time, a\.end_time, a\.current_bid, a\.min_bid, a\.Auctioncol, c\.`Cycle ID` AS cycleId, c\.Brand, c\.Model, c\.Age, c\.Colour, c\.gear_count, c\.break_type, c\.frame_size, c\.description, p\.Name AS sellerName, COUNT\(b\.bid_id\) AS bidCount '\s*\+\s*'FROM Auction a '\s*\+\s*'JOIN Cycle c ON a\.`Cycle_Cycle ID` = c\.`Cycle ID` '\s*\+\s*'JOIN Person p ON c\.`Person_Persson id` = p\.`Persson id` '\s*\+\s*'LEFT JOIN Bids b ON b\.`Auction_auction_id` = a\.auction_id '\s*\+\s*'GROUP BY a\.auction_id',/g,
  `'SELECT a.auction_id, a.start_time, a.end_time, a.current_bid, a.min_bid, c.cycle_id AS cycleId, c.brand, c.model, c.age, c.colour, c.gear_count, c.brake_type, c.frame_size, c.description, p.name AS sellerName, COUNT(b.bid_id) AS bidCount '
      + 'FROM auction a '
      + 'JOIN cycle c ON a.cycle_id = c.cycle_id '
      + 'JOIN person p ON c.owner_id = p.person_id '
      + 'LEFT JOIN bids b ON b.auction_id = a.auction_id '
      + 'GROUP BY a.auction_id',`
);

code = code.replace(/const cycleId = row\.cycleId \|\| row\["Cycle ID"\];/g, 'const cycleId = row.cycleId;');
code = code.replace(/SELECT photo_url FROM Cycle_Photos WHERE `Cycle_Cycle ID` = \?/g, 'SELECT photo_url FROM cycle_photos WHERE cycle_id = ?');

// GET /api/auctions/:id
code = code.replace(
  /'SELECT a\.auction_id, a\.Start_time, a\.end_time, a\.current_bid, a\.min_bid, a\.Auctioncol, c\.`Cycle ID` AS cycleId, c\.Brand, c\.Model, c\.Age, c\.Colour, c\.gear_count, c\.break_type, c\.frame_size, c\.description, p\.Name AS sellerName, COUNT\(b\.bid_id\) AS bidCount '\s*\+\s*'FROM Auction a '\s*\+\s*'JOIN Cycle c ON a\.`Cycle_Cycle ID` = c\.`Cycle ID` '\s*\+\s*'JOIN Person p ON c\.`Person_Persson id` = p\.`Persson id` '\s*\+\s*'LEFT JOIN Bids b ON b\.`Auction_auction_id` = a\.auction_id '\s*\+\s*'WHERE a\.auction_id = \? '\s*\+\s*'GROUP BY a\.auction_id',/g,
  `'SELECT a.auction_id, a.start_time, a.end_time, a.current_bid, a.min_bid, c.cycle_id AS cycleId, c.brand, c.model, c.age, c.colour, c.gear_count, c.brake_type, c.frame_size, c.description, p.name AS sellerName, COUNT(b.bid_id) AS bidCount '
      + 'FROM auction a '
      + 'JOIN cycle c ON a.cycle_id = c.cycle_id '
      + 'JOIN person p ON c.owner_id = p.person_id '
      + 'LEFT JOIN bids b ON b.auction_id = a.auction_id '
      + 'WHERE a.auction_id = ? '
      + 'GROUP BY a.auction_id',`
);

code = code.replace(
  /'SELECT b\.amount, b\.bid_time, p\.Name AS bidderName '\s*\+\s*'FROM Bids b '\s*\+\s*'JOIN Person p ON b\.`Person_Persson id` = p\.`Persson id` '\s*\+\s*'WHERE b\.`Auction_auction_id` = \? '\s*\+\s*'ORDER BY b\.bid_time DESC '\s*\+\s*'LIMIT 5',/g,
  `'SELECT b.amount, b.bid_time, p.name AS bidderName '
      + 'FROM bids b '
      + 'JOIN person p ON b.bidder_id = p.person_id '
      + 'WHERE b.auction_id = ? '
      + 'ORDER BY b.bid_time DESC '
      + 'LIMIT 5',`
);

// POST /api/auctions/:id/bids
code = code.replace(/SELECT current_bid, min_bid FROM Auction WHERE auction_id = \?/g, 'SELECT current_bid, min_bid FROM auction WHERE auction_id = ?');
code = code.replace(/INSERT INTO Bids \(amount, `Person_Persson id`, `Auction_auction_id`\) VALUES \(\?, \?, \?\)/g, 'INSERT INTO bids (amount, bidder_id, auction_id) VALUES (?, ?, ?)');
code = code.replace(/UPDATE Auction SET current_bid = \? WHERE auction_id = \?/g, 'UPDATE auction SET current_bid = ? WHERE auction_id = ?');

// POST /api/register
code = code.replace(/SELECT `Persson id` FROM Person WHERE Email = \?/g, 'SELECT person_id FROM person WHERE email = ?');
code = code.replace(/INSERT INTO Person \(`Name`, `Email`, `Contact number`, `PasswordHash`\) VALUES \(\?, \?, \?, \?\)/g, 'INSERT INTO person (name, email, contact_number, password_hash) VALUES (?, ?, ?, ?)');
code = code.replace(/INSERT INTO Student \(`student id`, `Person_Persson id`, `Branch`, `Year`, `Hostel`\) VALUES \(\?, \?, \?, \?, \?\)/g, 'INSERT INTO student (student_id, person_id, branch, year, hostel) VALUES (?, ?, ?, ?, ?)');

// POST /api/login
code = code.replace(
  /"SELECT p\.`Persson id` AS id, p\.Name, p\.Email, p\.`Contact number` AS Contact, p\.PasswordHash, s\.`student id` AS Roll_No, s\.`Branch`, s\.`Year`, s\.`Hostel` "\s*\+\s*"FROM Person p "\s*\+\s*"JOIN Student s ON p\.`Persson id` = s\.`Person_Persson id` "\s*\+\s*"WHERE p\.Email = \?";/g,
  `"SELECT p.person_id AS id, p.name, p.email, p.contact_number AS Contact, p.password_hash, s.student_id AS Roll_No, s.branch, s.year, s.hostel "
      + "FROM person p "
      + "JOIN student s ON p.person_id = s.person_id "
      + "WHERE p.email = ?";`
);
code = code.replace(/await bcrypt\.compare\(password, user\.PasswordHash\);/g, 'await bcrypt.compare(password, user.password_hash);');
code = code.replace(/user\.Name/g, 'user.name');
code = code.replace(/user\.Email/g, 'user.email');
code = code.replace(/user\.Branch/g, 'user.branch');
code = code.replace(/user\.Year/g, 'user.year');
code = code.replace(/user\.Hostel/g, 'user.hostel');

// POST /api/list-cycle
code = code.replace(/INSERT INTO Cycle \(Brand, Model, Age, Colour, gear_count, break_type, frame_size, description, `Person_Persson id`\) VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, \?\)/g, 'INSERT INTO cycle (brand, model, age, colour, gear_count, brake_type, frame_size, description, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
code = code.replace(/INSERT INTO Cycle_Photos \(`Cycle_Cycle ID`, photo_url\) VALUES \(\?, \?\)/g, 'INSERT INTO cycle_photos (cycle_id, photo_url) VALUES (?, ?)');
code = code.replace(/INSERT INTO Auction \(Start_time, end_time, current_bid, min_bid, `Cycle_Cycle ID`\) VALUES \(\?, \?, \?, \?, \?\)/g, 'INSERT INTO auction (start_time, end_time, current_bid, min_bid, cycle_id) VALUES (?, ?, ?, ?, ?)');

// GET /api/profile
code = code.replace(
  /"SELECT p\.`Persson id` AS id, p\.Name, p\.Email, p\.`Contact number` AS Contact, s\.`student id` AS Roll_No, s\.`Branch`, s\.`Year`, s\.`Hostel` "\s*\+\s*"FROM Person p "\s*\+\s*"JOIN Student s ON p\.`Persson id` = s\.`Person_Persson id` "\s*\+\s*"WHERE p\.`Persson id` = \?";/g,
  `"SELECT p.person_id AS id, p.name, p.email, p.contact_number AS Contact, s.student_id AS Roll_No, s.branch, s.year, s.hostel "
      + "FROM person p "
      + "JOIN student s ON p.person_id = s.person_id "
      + "WHERE p.person_id = ?";`
);

// GET /api/my-bids
code = code.replace(
  /SELECT b\.bid_id, b\.amount, b\.bid_time, a\.auction_id, a\.current_bid, a\.end_time,\s+c\.Brand, c\.Model, c\.Age, p\.Name AS sellerName\s+FROM Bids b\s+JOIN Auction a ON b\.Auction_auction_id = a\.auction_id\s+JOIN Cycle c ON a\.Cycle_Cycle ID = c\.Cycle ID\s+JOIN Person p ON c\.Person_Persson id = p\.Persson id\s+WHERE b\.Person_Persson id = \?\s+ORDER BY b\.bid_time DESC/g,
  `SELECT b.bid_id, b.amount, b.bid_time, a.auction_id, a.current_bid, a.end_time,
             c.brand, c.model, c.age, p.name AS sellerName
      FROM bids b
      JOIN auction a ON b.auction_id = a.auction_id
      JOIN cycle c ON a.cycle_id = c.cycle_id
      JOIN person p ON c.owner_id = p.person_id
      WHERE b.bidder_id = ?
      ORDER BY b.bid_time DESC`
);

code = code.replace(/cycleTitle: `\$\{row\.Brand\} \$\{row\.Model\}`\.trim\(\),/g, 'cycleTitle: `${row.brand} ${row.model}`.trim(),');
code = code.replace(/cycleAge: row\.Age,/g, 'cycleAge: row.age,');

// GET /api/my-listings
code = code.replace(
  /SELECT c\.Cycle ID, c\.Brand, c\.Model, c\.Age, c\.Colour, c\.description,\s+a\.auction_id, a\.current_bid, a\.min_bid, a\.end_time, a\.Start_time,\s+COUNT\(b\.bid_id\) AS bidCount\s+FROM Cycle c\s+LEFT JOIN Auction a ON c\.Cycle ID = a\.Cycle_Cycle ID\s+LEFT JOIN Bids b ON b\.Auction_auction_id = a\.auction_id\s+WHERE c\.Person_Persson id = \?\s+GROUP BY c\.Cycle ID, a\.auction_id\s+ORDER BY a\.Start_time DESC/g,
  `SELECT c.cycle_id, c.brand, c.model, c.age, c.colour, c.description,
             a.auction_id, a.current_bid, a.min_bid, a.end_time, a.start_time,
             COUNT(b.bid_id) AS bidCount
      FROM cycle c
      LEFT JOIN auction a ON c.cycle_id = a.cycle_id
      LEFT JOIN bids b ON b.auction_id = a.auction_id
      WHERE c.owner_id = ?
      GROUP BY c.cycle_id, a.auction_id
      ORDER BY a.start_time DESC`
);

code = code.replace(/cycleId: row\["Cycle ID"\],/g, 'cycleId: row.cycle_id,');
code = code.replace(/brand: row\.Brand,/g, 'brand: row.brand,');
code = code.replace(/model: row\.Model,/g, 'model: row.model,');
code = code.replace(/age: row\.Age,/g, 'age: row.age,');
code = code.replace(/colour: row\.Colour,/g, 'colour: row.colour,');
code = code.replace(/endTime: row\.end_time \? new Date\(row\.end_time\)\.toLocaleString\(\) : null,/g, 'endTime: row.end_time ? new Date(row.end_time).toLocaleString() : null,');

fs.writeFileSync(file, code);
console.log('src/index.ts updated completely.');
