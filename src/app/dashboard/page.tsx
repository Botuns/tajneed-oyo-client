"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  useDashboardStats,
  useUpcomingMeetings,
  useAbsenceAlerts,
  useMeetingAttendance,
  useAttendanceTrend,
} from "@/hooks/dashboard/use-dashboard";
import {
  StatCard,
  StatCardSkeleton,
  DualStatCard,
  AttendanceChart,
  AttendanceChartSkeleton,
  UpcomingMeetings,
  RecentAttendance,
  AbsenceAlerts,
} from "@/components/dashboard";

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: meetings = [], isLoading: meetingsLoading } =
    useUpcomingMeetings(5);
  const { data: absences = [], isLoading: absencesLoading } =
    useAbsenceAlerts();

  const { data: trend = [], isLoading: trendLoading } = useAttendanceTrend(6);

  // Today's meeting while it runs; otherwise the last meeting with check-ins.
  const lastHeld = trend.length ? trend[trend.length - 1] : null;
  const live = !!stats?.focusMeetingId;
  const attendance = live
    ? {
        meetingId: stats!.focusMeetingId,
        rate: stats!.attendanceRate,
        present: stats!.presentCount,
        expected: stats!.expectedCount,
        label: "Today",
      }
    : lastHeld
      ? {
          meetingId: lastHeld.meetingId,
          rate: lastHeld.rate,
          present: lastHeld.present,
          expected: lastHeld.expected,
          label: format(new Date(lastHeld.date), "MMM yyyy"),
        }
      : null;

  const { data: recentAttendance = [], isLoading: attendanceLoading } =
    useMeetingAttendance(attendance?.meetingId ?? null);

  const nextMeeting = stats?.nextMeetingDate
    ? new Date(stats.nextMeetingDate)
    : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            MKA Oyo Ilaqa attendance overview
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5">
          <Clock className="size-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {format(new Date(), "EEE, MMM d")}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {statsLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <DualStatCard
              icon={Users}
              leftStat={{
                label: "Amila",
                value: stats?.amilaCount ?? 0,
                sublabel: "Officers",
              }}
              rightStat={{
                label: "Dila Qaids",
                value: stats?.dilaQaidCount ?? 0,
                sublabel: stats?.mulkCount
                  ? `+${stats.mulkCount} mulk`
                  : undefined,
              }}
            />
            <DualStatCard
              icon={CalendarDays}
              leftStat={{
                label: "Next meeting",
                value: nextMeeting ? format(nextMeeting, "d MMM") : "—",
                sublabel: nextMeeting ? format(nextMeeting, "EEEE") : undefined,
              }}
              rightStat={{
                label: "Upcoming",
                value: stats?.upcomingMeetingsCount ?? 0,
                sublabel: "Meetings",
              }}
              highlighted
            />
            <DualStatCard
              icon={TrendingUp}
              leftStat={{
                label: "Attendance",
                value: attendance ? `${attendance.rate}%` : "—",
                sublabel: attendance?.label ?? "No meeting yet",
              }}
              rightStat={{
                label: "Present",
                value: attendance?.expected
                  ? `${attendance.present}/${attendance.expected}`
                  : attendance?.present ?? 0,
                sublabel: "Officers",
              }}
            />
            <StatCard
              title="Absence alerts"
              value={absencesLoading ? "…" : absences.length}
              subtitle="Missed last 3 meetings"
              icon={AlertTriangle}
            />
          </>
        )}
      </div>

      {/* Officers past the consecutive-absence limit */}
      <AbsenceAlerts absences={absences} isLoading={absencesLoading} />

      {/* Two Column Layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {trendLoading ? (
          <AttendanceChartSkeleton />
        ) : (
          <AttendanceChart data={trend} />
        )}
        <UpcomingMeetings meetings={meetings} isLoading={meetingsLoading} />
      </div>

      {/* Latest check-ins for the current (or most recent) meeting */}
      <RecentAttendance
        attendanceRecords={recentAttendance}
        isLoading={attendanceLoading}
      />
    </div>
  );
}
