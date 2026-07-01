export class User {
  id!: number;
  fullName!: string;
  dateOfBirth?: Date;
  userName!: string;
  email!: string;
  roles: ApplicationUserRole[] = [];
  usesDarkMode: boolean = false;
  lastLogin!: Date;
  isDeleted: boolean = false;
  deletedAt?: Date;
  createdAt?: Date;
  createdDate!: Date;
  updatedDate?: Date;
  userClaims: ApplicationUserClaim[];
  claims: string[];
  roleIds: number[];
  userClaimIds: number[];
  twoFactorConfigured: boolean;
  passwordNeedsReset: boolean;
  constructor(
    id: number,
    lastLogin: Date,
    createdDate: Date,
    fullName?: string,
    userName?: string,
    email?: string,
    roles?: ApplicationUserRole[],
    usesDarkMode?: boolean,

    isDeleted?: boolean,

    userClaims?: ApplicationUserClaim[],
    dateOfBirth?: Date,
    deletedAt?: Date,
    createdAt?: Date,
    updatedDate?: Date,
    twoFactorConfigured?: boolean,
    claims?: string[],
    passwordNeedsReset?: boolean,
    roleIds?: number[],
    userClaimIds?: number[],
  ) {
    this.id = id;
    this.passwordNeedsReset = passwordNeedsReset ?? false;
    this.fullName = fullName || '';
    this.userName = userName || '';
    this.email = email || '';
    this.roles = roles || [];
    this.usesDarkMode = usesDarkMode || false;
    this.lastLogin = lastLogin;
    this.isDeleted = isDeleted || false;
    this.createdDate = createdDate;
    this.userClaims = userClaims || [];
    this.dateOfBirth = dateOfBirth;
    this.deletedAt = deletedAt;
    this.claims = claims || [];
    this.createdAt = createdAt;
    this.updatedDate = updatedDate;
    this.twoFactorConfigured = twoFactorConfigured ?? false;
    this.roleIds = roleIds ?? [];
    this.userClaimIds = userClaimIds ?? [];
  }
}

export class ApplicationUserRole {
  id?: number;
  userId: number;
  roleId: number;
  createdDate: Date;
  updatedDate?: Date; // This makes the updatedDate optional

  constructor(
    userId: number,
    roleId: number,
    createdDate: Date,
    updatedDate?: Date,
    id?: number,
  ) {
    this.id = id;
    this.userId = userId;
    this.roleId = roleId;
    this.createdDate = createdDate;
    this.updatedDate = updatedDate;
  }
}

export interface ApplicationRole {
  id: number;
  name: string;
  description: string;
}
class ApplicationUserClaim {
  id?: number;
  userId!: number;
  claimId!: number;
  createdDate!: Date;
  updatedDate?: Date;
  applicationClaim?: ApplicationClaim;

  constructor(init?: Partial<ApplicationUserClaim>) {
    Object.assign(this, init);
  }
}

export class ApplicationClaim {
  id!: number;
  name!: string;
  claimValue!: string;
  description!: string;
  constructor(init?: Partial<ApplicationClaim>) {
    Object.assign(this, init);
  }
}
