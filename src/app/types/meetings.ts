export interface ICreateMeetingDto {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  organizer: string;
  expectedAttendees?: string[];
  status?: MeetingStatus;
}

export interface IUpdateMeetingDto {
  title?: string;
  description?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  organizer?: string;
  expectedAttendees?: string[];
  status?: MeetingStatus;
}

export type MeetingStatus =
  | "scheduled"
  | "ongoing"
  | "completed"
  | "cancelled"
  | "SCHEDULED"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

export interface CheckedInOfficer {
  id: string;
  name: string;
  email: string;
}

export interface IMeeting {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  time: string;
  location: string;
  attendees: number;
  organizer: string;
  expectedAttendees?: string[];
  status: MeetingStatus;
  createdAt: string;
  updatedAt: string;
  checkedInOfficers?: CheckedInOfficer[];
  totalCheckedIn?: number;
  // Name details for every expected attendee, including retired officers
  // (returned by GET /meetings/:id).
  expectedOfficers?: ExpectedOfficer[];
}

export interface ExpectedOfficer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  position: string;
  dila: string;
  uniqueCode?: string;
  isRetired: boolean;
}

export interface MeetingFilters {
  page?: number;
  limit?: number;
  status?: MeetingStatus;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface MeetingsResponse {
  data: IMeeting[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}