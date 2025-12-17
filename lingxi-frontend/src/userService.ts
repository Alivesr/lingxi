// Mock interfaces for demonstration purposes
interface UserData {
  name: string;
  email: string;
}

interface User extends UserData {
  id: string;
}

interface Database {
  findUser(userId: string): Promise<User | null>;
  createUser(userData: UserData): Promise<User>;
  updateUser(id: string, data: Partial<UserData>): Promise<User>;
}

// A mock database object
const database: Database = {
    findUser: async (userId: string) => ({ id: userId, name: 'Test User', email: 'test@example.com' }),
    createUser: async (userData: UserData) => ({ id: 'new-user', ...userData }),
    updateUser: async (id: string, data: Partial<UserData>) => ({ id, name: data.name || 'Updated', email: data.email || 'updated@example.com' })
};

class UserService {
  constructor(private database: Database) {}

  async createUser(userData: UserData): Promise<User> {
    // Implementation for creating a user
    return this.database.createUser(userData);
  }

  async updateUser(id: string, data: Partial<UserData>): Promise<User> {
    // Implementation for updating a user
    return this.database.updateUser(id, data);
  }
}

function getUserInfo(userId: string): Promise<User> {
  if (!userId) {
    throw new Error('需要提供用户ID');
  }

  return database.findUser(userId)
    .then(user => {
      if (!user) {
        throw new Error('未找到用户');
      }
      return user;
    });
}

export { UserService, getUserInfo };
