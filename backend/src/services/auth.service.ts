import { AppError } from "../middleware/error.middleware";
import { LoginInput, RegisterInput } from "../validators/auth.validator";
import { comparePassword } from "../utils/password";
import { signToken } from "../utils/jwt";
import { toPublicUser } from "../types/user";
import { createUser, findUserByEmail } from "./user.service";

export async function registerUser(input: RegisterInput) {
  const user = await createUser(input);
  const token = signToken({ userId: user.id });
  return { user: toPublicUser(user), token };
}

export async function loginUser(input: LoginInput) {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const isValidPassword = await comparePassword(input.password, user.password_hash);
  if (!isValidPassword) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const token = signToken({ userId: user.id });
  return { user: toPublicUser(user), token };
}
