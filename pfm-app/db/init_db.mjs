import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'pfm.db');
const schemaPath = path.join(__dirname, 'schema.sql');

const db = new DatabaseSync(dbPath);
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

const userId = 'user-1';
db.prepare(`
  INSERT OR REPLACE INTO users (
    id, name, contact, age, dob, employment_status, employer_name,
    monthly_take_home, annual_fixed_salary, variable_compensation,
    salary_credit_date, tax_regime, retirement_age, annual_increment_pct, inflation_rate_pct
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  userId, 'Aarav Sharma', 'aarav.sharma@example.in', 31, '1995-06-15',
  'salaried', 'TechNova India Pvt Ltd', 100000, 1450000, 150000,
  1, 'new', 60, 8, 6
);

db.prepare(`INSERT OR REPLACE INTO incomes VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
  'inc-1', userId, 'Monthly Take-Home Salary', 'salary', 100000, 'monthly', '2026-12-01', 0
);
db.prepare(`INSERT OR REPLACE INTO incomes VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
  'inc-2', userId, 'Savings & FD Interest', 'interest', 5000, 'monthly', '2026-12-05', 0
);

db.prepare(`INSERT OR REPLACE INTO loans VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
  'loan-1', userId, 'HDFC Home Loan', 'Home loan', 2500000, 1850000, 8.5, 20000, 156, 'floating', 5, 0, 'NACH'
);

db.prepare(`INSERT OR REPLACE INTO emergency_funds VALUES (?, ?, ?, ?)`).run(
  userId, 6, 180000, 5000
);

console.log('SQLite database initialized and seeded at:', dbPath);
