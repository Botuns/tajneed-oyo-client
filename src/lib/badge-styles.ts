import { PositionType } from "@/app/types/officer";

/**
 * Position-type badge colours with dark-theme variants. (The helper in
 * app/types/officer.ts only has light colours.)
 */
export function positionBadgeClasses(type: PositionType): string {
  switch (type) {
    case PositionType.EXECUTIVE:
      return "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300";
    case PositionType.HEAD:
      return "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300";
    case PositionType.ASSISTANT:
      return "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300";
    case PositionType.SPECIAL:
      return "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}
