import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)) });

// Konfigurasi connection pool MySQL
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "maul-db",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "db_so_app",
  socketPath: process.env.DB_SOCKET || undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: "Z",
});

// TIMESTAMP dibaca dalam UTC, kemudian ditampilkan dan dikelompokkan dalam WIB.
pool.on("connection", (connection) => {
  connection.query("SET SESSION time_zone = '+00:00'", (error) => {
    if (error) {
      console.error("[DB] Gagal mengatur zona waktu koneksi:", error.code);
      connection.destroy();
    }
  });
});

// Statistik dan pagination menggunakan satu snapshot agar konsisten saat data berubah.
export async function readSnapshot(read) {
  const connection = await pool.getConnection();
  try {
    await connection.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await connection.query("START TRANSACTION READ ONLY");
    const result = await read(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      connection.destroy();
    }
    throw error;
  } finally {
    connection.release();
  }
}

// Fungsi inisialisasi tabel responden saat startup server
export async function initDatabase() {
  let connection;
  try {
    connection = await pool.getConnection();

    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS responden (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama_lengkap VARCHAR(100) NOT NULL,
        nim VARCHAR(20) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        no_hp VARCHAR(20) NOT NULL,
        program_studi VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await connection.query(createTableQuery);
    console.log("[DB] Koneksi database berhasil dan tabel `responden` siap.");
  } catch (error) {
    console.error("[DB FATAL] Gagal menghubungkan atau menginisialisasi database:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
