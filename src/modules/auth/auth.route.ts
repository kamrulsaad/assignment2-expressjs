import { Router } from "express";
import { authController } from "./auth.controller";
import validateRequest from "../../middleware/validateRequest";
import { authValidation } from "./auth.validation";

const router = Router();

router.post("/signup", validateRequest(authValidation.signupSchema), authController.registerUser)

export const authRoute = router;
