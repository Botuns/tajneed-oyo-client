import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@/app/services/attendance";
import { IAttendance, ICheckInMulkWalkInDto } from "@/app/types/attendance";
import { toast } from "@/hooks/use-toast";

interface MulkCheckInParams {
  meetingId: string;
  uniqueCode: string;
}

function attendeeName(data: IAttendance, fallback: string) {
  return data.officer
    ? `${data.officer.firstName} ${data.officer.lastName}`.trim()
    : fallback;
}

// Mulk member with an existing code.
export function useMulkCheckIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ meetingId, uniqueCode }: MulkCheckInParams) =>
      attendanceService.checkInMulkByCode(meetingId, uniqueCode),
    onSuccess: (data: IAttendance) => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      toast({
        title: "Mulk check-in successful",
        description: `${attendeeName(data, "The mulk member")} has been checked in.`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Mulk check-in failed",
        description:
          error.message ||
          "Unable to check in. Verify the code belongs to a mulk member.",
        variant: "destructive",
      });
    },
  });
}

// Mulk member without a code: registered on first visit and issued a code.
export function useMulkWalkIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: ICheckInMulkWalkInDto) =>
      attendanceService.checkInMulkWalkIn(dto),
    onSuccess: (data: IAttendance, variables: ICheckInMulkWalkInDto) => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      queryClient.invalidateQueries({ queryKey: ["officers"] });
      const name = attendeeName(
        data,
        `${variables.firstName} ${variables.lastName}`
      );
      toast({
        title: data.registered
          ? "Mulk member registered and checked in"
          : "Mulk check-in successful",
        description: data.registered
          ? `${name}'s code is ${data.officer?.uniqueCode}. They can use it next time.`
          : `${name} has been checked in.`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Mulk check-in failed",
        description: error.message || "Unable to check in. Please try again.",
        variant: "destructive",
      });
    },
  });
}
