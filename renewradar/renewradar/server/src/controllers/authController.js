import { getPublicUser, loginUser, registerUser } from '../services/authService.js';
import { validateLogin, validateRegistration } from '../validators/authValidator.js';

export async function register(req, res) {
  res.status(201).json(await registerUser(validateRegistration(req.body)));
}

export async function login(req, res) {
  res.json(await loginUser(validateLogin(req.body)));
}

export async function currentUser(req, res) {
  const user = await getPublicUser(req.user.id);
  if (!user) return res.status(401).json({ error: 'User account is unavailable', code: 'USER_UNAVAILABLE' });
  return res.json({ user });
}
