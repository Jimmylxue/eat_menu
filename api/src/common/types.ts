import type { Request } from 'express';
import type { FamilyMember, User } from '../entities/index.js';

export interface AuthedRequest extends Request {
  user?: User;
  membership?: FamilyMember;
}
