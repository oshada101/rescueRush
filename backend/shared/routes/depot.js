import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";
import { listDepots, getDepot } from "../controllers/depotController.js";

const router = Router();

const requireManagerOrAdmin = (req, res, next) => {
    if (req.user.role !== "manager" && req.user.role !== "admin") {
        return res.status(403).json({ error: "Permission denied" });
    }
    next();
};

router.use(requireAuth);
router.get("/", requireManagerOrAdmin, listDepots);
router.get("/:id", requireManagerOrAdmin, getDepot);

export default router;
