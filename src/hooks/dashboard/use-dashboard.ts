"use client";

import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "@/app/services/attendance";
import { meetingService } from "@/app/services/meetings";
import { officerService } from "@/app/services/officer";
import {
  DashboardStats,
  IAttendance,
  IBreakdownAttendance,
  ThreeMonthAbsence,
} from "@/app/types/attendance";
import { IMeeting } from "@/app/types/meetings";

// The API reports a running meeting as IN_PROGRESS.
export function isOngoing(status: string): boolean {
  return ["ongoing", "in_progress"].includes(status.toLowerCase());
}

const isCancelled = (m: IMeeting) => m.status.toLowerCase() === "cancelled";

/** The meeting in progress, else the most recent one already held. */
function pickFocusMeeting(meetings: IMeeting[]): IMeeting | undefined {
  const usable = meetings.filter((m) => !isCancelled(m));
  const ongoing = usable.find((m) => isOngoing(m.status));
  if (ongoing) return ongoing;
  const now = Date.now();
  return usable
    .filter((m) => new Date(m.date).getTime() <= now)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
}

const isDilaQaid = (position?: string) =>
  /^dila[\s_-]*qaid$/i.test((position ?? "").trim());

export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const [officers, upcomingMeetings, allMeetings] = await Promise.all([
        officerService.getAll(),
        meetingService.getUpcoming(),
        meetingService.getAll({ page: 1, limit: 100 }),
      ]);

      const members = officers.filter((o) => !o.isMulk);
      const dilaQaidCount = members.filter((o) => isDilaQaid(o.position)).length;
      const focus = pickFocusMeeting(allMeetings.data ?? []);
      const next = [...upcomingMeetings].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      )[0];

      let attendanceRate = 0;
      let presentCount = 0;
      let expectedCount = 0;
      if (focus) {
        try {
          const stats = await attendanceService.getStats(focus.id);
          attendanceRate = stats.attendanceRate ?? 0;
          presentCount = stats.presentExpected ?? stats.present ?? 0;
          expectedCount = stats.totalExpected ?? 0;
        } catch {
          // Meeting might not have attendance data yet
        }
      }

      return {
        amilaCount: members.length - dilaQaidCount,
        dilaQaidCount,
        mulkCount: officers.length - members.length,
        upcomingMeetingsCount: upcomingMeetings.length,
        nextMeetingDate: next?.date ?? null,
        focusMeetingId: focus?.id ?? null,
        focusMeetingDate: focus?.date ?? null,
        focusMeetingOngoing: focus ? isOngoing(focus.status) : false,
        attendanceRate,
        presentCount,
        expectedCount,
      };
    },
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

export function useUpcomingMeetings(limit = 5) {
  return useQuery<IMeeting[]>({
    queryKey: ["dashboard", "upcoming-meetings", limit],
    queryFn: async () => {
      const meetings = await meetingService.getUpcoming();
      return meetings.slice(0, limit);
    },
    staleTime: 30000,
  });
}

// Officers who missed their last 3 consecutive meetings (since the imarah
// began; mulk members excluded). Computed by the API.
export function useAbsenceAlerts() {
  return useQuery<ThreeMonthAbsence[]>({
    queryKey: ["dashboard", "absence-alerts"],
    queryFn: () => attendanceService.getThreeMonthAbsences(),
    staleTime: 5 * 60 * 1000,
  });
}

// Latest check-ins for a meeting, with names (from the breakdown endpoint,
// which populates the officer/guest behind each record).
export function useMeetingAttendance(meetingId: string | null) {
  return useQuery<IAttendance[]>({
    queryKey: ["attendance", "meeting", meetingId, "recent"],
    queryFn: async () => {
      const breakdown = await attendanceService.getMeetingBreakdown(meetingId!);
      const records: IBreakdownAttendance[] = [
        ...(breakdown.officers ?? []),
        ...(breakdown.dilaQaids ?? []),
        ...(breakdown.mulk ?? []),
        ...(breakdown.guests ?? []),
      ];
      return records
        .map((record) => {
          const user = typeof record.userId === "object" ? record.userId : null;
          return {
            ...record,
            userId: user ? String(user._id) : String(record.userId),
            officer: user
              ? {
                  _id: String(user._id),
                  firstName: user.firstName ?? "",
                  lastName: user.lastName ?? "",
                  email: user.email ?? "",
                  uniqueCode: user.uniqueCode ?? "",
                  position: user.position,
                  dila: user.dila,
                }
              : undefined,
          } as IAttendance;
        })
        .sort(
          (a, b) =>
            new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime()
        );
    },
    enabled: !!meetingId,
    staleTime: 15000,
  });
}
