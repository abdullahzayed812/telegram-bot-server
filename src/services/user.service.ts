import pool from "../config/db";
import { User } from "../types";

export class UserService {
  public async getAllUsers(page: number = 1, limit: number = 10): Promise<{ users: User[]; total: number }> {
    const offset = (page - 1) * limit;

    const [users] = await pool.query<User[]>("SELECT * FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?", [
      limit,
      offset,
    ]);

    const [countResult] = await pool.query<any[]>("SELECT COUNT(*) as total FROM users");
    const total = countResult[0].total;

    return { users: users as User[], total };
  }

  public async getUserById(id: number): Promise<User | null> {
    const [users] = await pool.query<User[]>("SELECT * FROM users WHERE id = ?", [id]);
    return Array.isArray(users) && users.length > 0 ? users[0] : null;
  }

  public async deleteUser(id: number): Promise<void> {
    await pool.query("DELETE FROM users WHERE id = ?", [id]);
  }
}

export const userService = new UserService();
