export enum AttendanceStatus {
  PRESENT = "PRESENT",
  ABSENT = "ABSENT",
  LATE = "LATE",
  EXCUSED = "EXCUSED",
}

export enum AttendanceType {
  FINGERPRINT = "FINGERPRINT",
  UNIQUE_CODE = "UNIQUE_CODE",
  GUEST_DETAILS = "GUEST_DETAILS",
  MANUAL = "MANUAL", // Registered at the desk, or marked by the system/admin
}

// Auxiliary organisation (or body) a walk-in guest belongs to.
export enum AuxiliaryType {
  KHUDDAM = "KHUDDAM",
  ATFAL = "ATFAL",
  ANSARULLAH = "ANSARULLAH",
  LAJNA = "LAJNA",
  JAMAAT = "JAMAAT",
  OTHERS = "OTHERS",
}

// Roles surfaced by the per-meeting attendance breakdown endpoint.
export enum AttendanceRole {
  OFFICER = "OFFICER", // Officer that is neither mulk nor Dila Qaid
  DILA_QAID = "DILA_QAID", // Officer with position === "DILA_QAID"
  MULK = "MULK", // Officer with isMulk === true
  GUEST = "GUEST", // Walk-in guest
}

export const AUXILIARY_LABELS: Record<AuxiliaryType, string> = {
  [AuxiliaryType.ANSARULLAH]: "Ansarullah",
  [AuxiliaryType.LAJNA]: "Lajna Imaillah",
  [AuxiliaryType.KHUDDAM]: "Khuddam",
  [AuxiliaryType.ATFAL]: "Atfal",
  [AuxiliaryType.JAMAAT]: "Jama'at", // Jama'at officials, missionaries
  [AuxiliaryType.OTHERS]: "Others",
};

// Order shown at the check-in desk (most common walk-ins first).
export const AUXILIARY_ORDER: AuxiliaryType[] = [
  AuxiliaryType.ANSARULLAH,
  AuxiliaryType.LAJNA,
  AuxiliaryType.KHUDDAM,
  AuxiliaryType.ATFAL,
  AuxiliaryType.JAMAAT,
  AuxiliaryType.OTHERS,
];

export function auxiliaryLabel(value?: string | null): string {
  if (!value) return "—";
  return AUXILIARY_LABELS[value as AuxiliaryType] ?? value;
}

export enum Month {
  JANUARY = "JANUARY",
  FEBRUARY = "FEBRUARY",
  MARCH = "MARCH",
  APRIL = "APRIL",
  MAY = "MAY",
  JUNE = "JUNE",
  JULY = "JULY",
  AUGUST = "AUGUST",
  SEPTEMBER = "SEPTEMBER",
  OCTOBER = "OCTOBER",
  NOVEMBER = "NOVEMBER",
  DECEMBER = "DECEMBER",
}

export interface IAttendance {
  _id: string;
  meetingId: string;
  userId: string;
  userType: "ADMIN" | "OFFICER" | "GUEST";
  attendanceType: AttendanceType;
  meetingDate: string;
  checkInTime: string;
  checkOutTime?: string;
  month: Month;
  verified: boolean;
  verifiedBy?: string;
  status: AttendanceStatus;
  remarks?: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  // Returned by the officer/mulk check-in endpoints.
  officer?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    uniqueCode: string;
    position?: string;
    dila?: string;
    isMulk?: boolean;
  };
  // Returned by the guest check-in endpoint.
  guest?: {
    _id: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    auxiliary: AuxiliaryType;
    dila?: string;
    purpose?: string;
  };
  // True when a mulk member was registered (and issued a code) at check-in.
  registered?: boolean;
}

export interface AttendanceStats {
  present: number;
  absent: number;
  late: number;
  excused: number;
  totalExpected: number;
  presentExpected: number;
  attendanceRate: number;
}

export interface ThreeMonthAbsence {
  officer: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    uniqueCode: string;
    position?: string;
    dila?: string;
  };
  consecutiveAbsences: number;
  // Oldest first, e.g. ["December 2026", "January 2027", "February 2027"]
  months: string[];
  missedMeetings?: { id: string; title: string; date: string }[];
  lastAttendance?: {
    meetingId: string;
    meetingDate: string;
    status: AttendanceStatus;
  } | null;
}

export interface DashboardStats {
  amilaCount: number;
  dilaQaidCount: number;
  mulkCount: number;
  upcomingMeetingsCount: number;
  nextMeetingDate: string | null;
  // Today's meeting, if any (null otherwise; the dashboard then shows the
  // last meeting that had check-ins, from the attendance trend).
  focusMeetingId: string | null;
  focusMeetingDate: string | null;
  focusMeetingOngoing: boolean;
  attendanceRate: number;
  presentCount: number;
  expectedCount: number;
}

// Walk-in guest: no pre-registration. Only name, phone and auxiliary are
// required; the backend creates the Guest record inline (or reuses and
// refreshes an existing guest with the same phone number).
export interface ICheckInGuestDto {
  meetingId: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  auxiliary: AuxiliaryType;
  email?: string;
  state?: string;
  dila?: string;
  purpose?: string;
}

// Mulk member without a code yet: registered on first visit (matched by
// phone afterwards) and issued an MKA-OYO code.
export interface ICheckInMulkWalkInDto {
  meetingId: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email?: string;
  position?: string;
  dila?: string;
}

// A user (officer or guest) as populated inside a breakdown attendance record.
export interface IPopulatedAttendee {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  // Officer-only fields
  uniqueCode?: string;
  position?: string;
  dila?: string;
  isMulk?: boolean;
  // Guest-only fields
  auxiliary?: AuxiliaryType;
  state?: string;
  purpose?: string;
}

// Attendance record as returned by the breakdown endpoint, where `userId`
// is populated with the officer/guest document.
export interface IBreakdownAttendance extends Omit<IAttendance, "userId"> {
  userId: string | IPopulatedAttendee;
}

export interface MeetingAttendanceBreakdown {
  officers: IBreakdownAttendance[];
  dilaQaids: IBreakdownAttendance[];
  mulk: IBreakdownAttendance[];
  guests: IBreakdownAttendance[];
}

export interface RoleStats {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

// Role keys + totals only: components derive role keys from this type.
export interface MeetingStatsBreakdown {
  officers: RoleStats;
  dilaQaids: RoleStats;
  mulk: RoleStats;
  guests: RoleStats;
  totals: RoleStats;
}

export interface MeetingStatsBreakdownResponse extends MeetingStatsBreakdown {
  // Guests per auxiliary, e.g. { ANSARULLAH: 3, LAJNA: 1 }
  guestsByAuxiliary?: Partial<Record<AuxiliaryType, number>>;
}
