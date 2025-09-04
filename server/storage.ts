import { type User, type InsertUser, type UpsertUser, type Essay, type InsertEssay, type Achievement, type UserAchievement, type Topic } from "@shared/schema";
import { users, essays, achievements, userAchievements, topics } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  getOrCreateDefaultUser(): Promise<User>;
  calculateUserProgress(userId: string): Promise<User>;
  
  // Essay operations
  getEssaysByUserId(userId: string): Promise<Essay[]>;
  getEssay(id: string): Promise<Essay | undefined>;
  createEssay(essay: InsertEssay): Promise<Essay>;
  updateEssay(id: string, updates: Partial<Essay>): Promise<Essay | undefined>;
  deleteEssay(id: string): Promise<boolean>;
  
  // Achievement operations
  getAchievements(): Promise<Achievement[]>;
  getUserAchievements(userId: string): Promise<UserAchievement[]>;
  unlockAchievement(userId: string, achievementId: string): Promise<UserAchievement>;
  
  // Topic operations
  getTopics(): Promise<Topic[]>;
  getTopicsByCategory(category: string): Promise<Topic[]>;
  getHotTopics(): Promise<Topic[]>;
}


export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    // Check if achievements exist, if not create them
    const existingAchievements = await db.select().from(achievements).limit(1);
    if (existingAchievements.length === 0) {
      await this.createDefaultAchievements();
    }

    // Check if topics exist, if not create them
    const existingTopics = await db.select().from(topics).limit(1);
    if (existingTopics.length === 0) {
      await this.createDefaultTopics();
    }
  }

  private async createDefaultAchievements() {
    const defaultAchievements = [
      {
        name: "Primeira Redação",
        description: "Escreva sua primeira redação",
        icon: "fas fa-medal",
        category: "writing",
        requirement: 1,
      },
      {
        name: "Streak 7 Dias",
        description: "Estude por 7 dias consecutivos",
        icon: "fas fa-fire",
        category: "streak",
        requirement: 7,
      },
      {
        name: "Nota 900+",
        description: "Alcance uma nota acima de 900 pontos",
        icon: "fas fa-crown",
        category: "score",
        requirement: 900,
      },
    ];

    await db.insert(achievements).values(defaultAchievements);
  }

  private async createDefaultTopics() {
    const defaultTopics = [
      {
        title: "Inteligência Artificial na Educação",
        description: "Oportunidades e desafios da IA no ambiente escolar",
        category: "Tecnologia",
        difficulty: "medium",
        isHot: true,
      },
      {
        title: "Saúde Mental dos Jovens",
        description: "Desafios psicológicos na era digital",
        category: "Sociedade",
        difficulty: "medium", 
        isHot: true,
      },
      {
        title: "Sustentabilidade Urbana",
        description: "Desafios ambientais nas grandes metrópoles",
        category: "Meio Ambiente",
        difficulty: "hard",
        isHot: false,
      },
    ];

    await db.insert(topics).values(defaultTopics);
  }

  private calculateLevel(xp: number): string {
    if (xp >= 1000) return "Mestre da Redação";
    if (xp >= 500) return "Argumentador";
    if (xp >= 200) return "Desenvolvedor";
    return "Iniciante";
  }

  private calculateStudyStreak(lastStudyDate: Date | null): number {
    if (!lastStudyDate) return 0;
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    
    const lastStudy = new Date(lastStudyDate);
    const daysDifference = Math.floor((today.getTime() - lastStudy.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDifference <= 1) {
      // Continue streak
      return 1; // This should be calculated based on previous streak data
    }
    
    return 0; // Streak broken
  }

  async getOrCreateDefaultUser(): Promise<User> {
    // Try to get existing user
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingUsers.length > 0) {
      return this.calculateUserProgress(existingUsers[0].id);
    }

    // Create default user
    const defaultUser = {
      username: "estudante",
      email: "estudante@example.com" as string | null,
      firstName: "Estudante" as string | null,
      lastName: "ENEM" as string | null,
      level: "Iniciante",
      xp: 0,
      studyStreak: 0,
      lastStudyDate: null as Date | null,
    };

    const [newUser] = await db.insert(users).values(defaultUser).returning();
    return newUser;
  }

  async calculateUserProgress(userId: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const userEssays = await this.getEssaysByUserId(userId);
    
    // Calculate XP based on essays written and scores
    let totalXP = 0;
    userEssays.forEach(essay => {
      totalXP += 50; // Base XP for writing
      if (essay.score) {
        totalXP += Math.floor(essay.score / 20); // Bonus XP based on score
      }
    });

    const newLevel = this.calculateLevel(totalXP);
    
    // Update user progress
    const updatedUser = await this.updateUser(userId, {
      xp: totalXP,
      level: newLevel,
      lastStudyDate: userEssays.length > 0 ? new Date() : user.lastStudyDate,
    });

    return updatedUser || user;
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      ...insertUser,
      level: "Iniciante",
      xp: 0,
      studyStreak: 0,
    }).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Essay operations
  async getEssaysByUserId(userId: string): Promise<Essay[]> {
    return await db
      .select()
      .from(essays)
      .where(eq(essays.userId, userId))
      .orderBy(desc(essays.createdAt));
  }

  async getEssay(id: string): Promise<Essay | undefined> {
    const [essay] = await db.select().from(essays).where(eq(essays.id, id));
    return essay;
  }

  async createEssay(insertEssay: InsertEssay): Promise<Essay> {
    const [essay] = await db.insert(essays).values({
      ...insertEssay,
      score: insertEssay.score || null,
      feedback: insertEssay.feedback || null,
      isDraft: insertEssay.isDraft ?? true,
    }).returning();
    
    // Update user progress after creating essay
    await this.calculateUserProgress(essay.userId);
    
    return essay;
  }

  async updateEssay(id: string, updates: Partial<Essay>): Promise<Essay | undefined> {
    const [essay] = await db
      .update(essays)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(essays.id, id))
      .returning();
    
    if (essay) {
      // Update user progress after updating essay
      await this.calculateUserProgress(essay.userId);
    }
    
    return essay;
  }

  async deleteEssay(id: string): Promise<boolean> {
    const result = await db.delete(essays).where(eq(essays.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Achievement operations
  async getAchievements(): Promise<Achievement[]> {
    return await db.select().from(achievements);
  }

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return await db
      .select()
      .from(userAchievements)
      .where(eq(userAchievements.userId, userId));
  }

  async unlockAchievement(userId: string, achievementId: string): Promise<UserAchievement> {
    const [userAchievement] = await db
      .insert(userAchievements)
      .values({
        userId,
        achievementId,
      })
      .returning();
    return userAchievement;
  }

  // Topic operations
  async getTopics(): Promise<Topic[]> {
    return await db.select().from(topics).orderBy(desc(topics.createdAt));
  }

  async getTopicsByCategory(category: string): Promise<Topic[]> {
    return await db
      .select()
      .from(topics)
      .where(eq(topics.category, category))
      .orderBy(desc(topics.createdAt));
  }

  async getHotTopics(): Promise<Topic[]> {
    return await db
      .select()
      .from(topics)
      .where(eq(topics.isHot, true))
      .orderBy(desc(topics.createdAt));
  }
}

export const storage = new DatabaseStorage();
