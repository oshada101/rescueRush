import requireAuth from "../../shared/middleware/requireAuth.js";

const requireCommand = (req, res, next) => {
    requireAuth(req, res, () => {
        if (!req.user) {
            return res.status(401).json({ error: "Authentication required" });
        }
        if (!["command", "admin", "manager"].includes(req.user.role)) {
            return res.status(403).json({ error: "Access denied: command, admin, or manager role required" });
        }
        next();
    });
};

export default requireCommand;
