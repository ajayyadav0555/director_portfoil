import express from "express";
import { createContact } from "../controllers/contact.controller.js";
import { allUsers } from "../controllers/users.controller.js";

const router = express.Router();

router.post("/", createContact);
router.get("/", allUsers)

export default router;