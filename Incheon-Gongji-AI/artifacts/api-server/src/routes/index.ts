import { Router, type IRouter } from "express";
import healthRouter from "./health";
import noticesRouter from "./notices";
import chatRouter from "./chat";
import todosRouter from "./todos";
import triggersRouter from "./triggers";
import bookmarksRouter from "./bookmarks";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(noticesRouter);
router.use(chatRouter);
router.use(todosRouter);
router.use(triggersRouter);
router.use(bookmarksRouter);

export default router;
