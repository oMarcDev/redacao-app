import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertEssaySchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // User routes
  app.get("/api/user/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get or create default user
  app.get("/api/user", async (req, res) => {
    try {
      const user = await storage.getOrCreateDefaultUser();
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Essays routes - get essays for default user
  app.get("/api/essays/user/:userId", async (req, res) => {
    try {
      let userId = req.params.userId;
      
      // If requesting for demo-user, get or create the default user
      if (userId === "demo-user") {
        const defaultUser = await storage.getOrCreateDefaultUser();
        userId = defaultUser.id;
      }
      
      const essays = await storage.getEssaysByUserId(userId);
      res.json(essays);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/essays", async (req, res) => {
    try {
      let essayData = req.body;
      
      // If creating essay for demo-user, get or create the default user
      if (essayData.userId === "demo-user") {
        const defaultUser = await storage.getOrCreateDefaultUser();
        essayData.userId = defaultUser.id;
      }
      
      const validatedData = insertEssaySchema.parse(essayData);
      const essay = await storage.createEssay(validatedData);
      res.status(201).json(essay);
    } catch (error) {
      res.status(400).json({ message: "Invalid essay data" });
    }
  });

  app.patch("/api/essays/:id", async (req, res) => {
    try {
      const essay = await storage.updateEssay(req.params.id, req.body);
      if (!essay) {
        return res.status(404).json({ message: "Essay not found" });
      }
      res.json(essay);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Achievements routes
  app.get("/api/achievements", async (req, res) => {
    try {
      const achievements = await storage.getAchievements();
      res.json(achievements);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/user/:userId/achievements", async (req, res) => {
    try {
      const userAchievements = await storage.getUserAchievements(req.params.userId);
      res.json(userAchievements);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Topics routes
  app.get("/api/topics", async (req, res) => {
    try {
      const topics = await storage.getTopics();
      res.json(topics);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/topics/hot", async (req, res) => {
    try {
      const hotTopics = await storage.getHotTopics();
      res.json(hotTopics);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/topics/category/:category", async (req, res) => {
    try {
      const topics = await storage.getTopicsByCategory(req.params.category);
      res.json(topics);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // AI Correction simulation endpoint
  app.post("/api/essays/:id/correct", async (req, res) => {
    try {
      const essay = await storage.getEssay(req.params.id);
      if (!essay) {
        return res.status(404).json({ message: "Essay not found" });
      }

      // Simulate AI correction
      const simulatedScore = Math.floor(Math.random() * 200) + 800; // 800-1000 range
      const feedback = {
        tese: Math.floor(Math.random() * 21) + 80, // 80-100
        argumentacao: Math.floor(Math.random() * 21) + 80,
        coesao: Math.floor(Math.random() * 21) + 75,
        repertorio: Math.floor(Math.random() * 21) + 85,
        intervencao: Math.floor(Math.random() * 21) + 75,
        comments: [
          "Tese bem estruturada e clara",
          "Argumentos consistentes com repertório adequado",
          "Conectivos utilizados adequadamente",
          "Proposta de intervenção viável"
        ]
      };

      const updatedEssay = await storage.updateEssay(req.params.id, {
        score: simulatedScore,
        feedback,
        isDraft: false,
      });

      res.json({ essay: updatedEssay, score: simulatedScore, feedback });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
