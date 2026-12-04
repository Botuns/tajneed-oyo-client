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

  const { data: recentAttendance = [], isLoading: attendanceLoading } =
    useMeetingAttendance(stats?.focusMeetingId ?? null);

  const nextMeeting = stats?.nextMeetingDate
    ? new Date(stats.nextMeetingDate)
    : null;
  const focusLabel = stats?.focusMeetingDate
    ? stats.focusMeetingOngoing
      ? "In progress"
      : format(new Date(stats.focusMeetingDate), "MMM yyyy")
    : "No meeting yet";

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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                value: `${stats?.attendanceRate ?? 0}%`,
                sublabel: focusLabel,
              }}
              rightStat={{
                label: "Present",
                value: stats?.expectedCount
                  ? `${stats.presentCount}/${stats.expectedCount}`
                  : stats?.presentCount ?? 0,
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
        {statsLoading ? <AttendanceChartSkeleton /> : <AttendanceChart />}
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
