"use client";

import * as React from "react";
import { format, isSameDay, startOfDay } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import {
    CheckCircle2,
    ChevronDown,
    Fingerprint,
    KeyRound,
    Loader2,
    Search,
    UserCheck,
    UserPlus,
    Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useMeetings } from "@/hooks/meetings/queries/useMeetings";
import { useCheckIn } from "@/hooks/attendance/mutations/useCheckIn";
import {
    useMulkCheckIn,
    useMulkWalkIn,
} from "@/hooks/attendance/mutations/useMulkCheckIn";
import { useGuestCheckIn } from "@/hooks/attendance/mutations/useGuestCheckIn";
import {
    useMeetingBreakdown,
    useMeetingStatsBreakdown,
} from "@/hooks/attendance/queries/useMeetingBreakdown";
import { officerService } from "@/app/services/officer";
import { IMeeting } from "@/app/types/meetings";
import { IOfficer } from "@/app/types/officer";
import {
    AttendanceStatus,
    AUXILIARY_ORDER,
    AUXILIARY_LABELS,
    AuxiliaryType,
    IAttendance,
    IBreakdownAttendance,
    IPopulatedAttendee,
    auxiliaryLabel,
} from "@/app/types/attendance";
import {
    OFFICER_CODE_PREFIX,
    normalizeOfficerCode,
} from "@/app/utils/unique-code";

type CheckInMode = "officer" | "mulk" | "guest";

const MODES: {
    value: CheckInMode;
    label: string;
    short: string;
    icon: React.ElementType;
}[] = [
    { value: "officer", label: "Officer / Dila Qaid", short: "Officer", icon: UserCheck },
    { value: "mulk", label: "Mulk Member", short: "Mulk", icon: Users },
    { value: "guest", label: "Guest / Other Auxiliary", short: "Guest", icon: UserPlus },
];

// Inputs use 16px text on phones so iOS does not zoom in on focus.
const FIELD = "h-11 text-base sm:text-sm";

// ---------------------------------------------------------------------------
// Meeting helpers
// ---------------------------------------------------------------------------

function statusKey(status: string): string {
    const s = status.toLowerCase();
    return s === "in_progress" ? "ongoing" : s;
}

/**
 * Default meeting for the desk: one in progress, else today's, else the next
 * upcoming one, else the most recent.
 */
function pickDefaultMeeting(meetings: IMeeting[]): IMeeting | undefined {
    const usable = meetings.filter((m) => statusKey(m.status) !== "cancelled");
    const ongoing = usable.find((m) => statusKey(m.status) === "ongoing");
    if (ongoing) return ongoing;

    const now = new Date();
    const today = usable.find((m) => isSameDay(new Date(m.date), now));
    if (today) return today;

    const todayStart = startOfDay(now).getTime();
    const byDate = [...usable].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return (
        byDate.find((m) => new Date(m.date).getTime() >= todayStart) ??
        byDate[byDate.length - 1]
    );
}

function attendeeOf(record: IBreakdownAttendance): IPopulatedAttendee | null {
    return typeof record.userId === "object" ? record.userId : null;
}

function attendeeId(record: IBreakdownAttendance): string {
    const user = attendeeOf(record);
    return user ? String(user._id) : String(record.userId);
}

function matchesQuery(officer: IOfficer, query: string): boolean {
    const haystack = [
        officer.firstName,
        officer.lastName,
        officer.position,
        officer.dila,
        officer.uniqueCode,
    ]
        .join(" ")
        .toLowerCase();
    return query
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => haystack.includes(token));
}

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function SuccessBanner({
    title,
    detail,
    code,
}: {
    title: string;
    detail: string;
    code?: string;
}) {
    return (
        <div
            role="status"
            className="flex items-start gap-3 rounded-lg bg-green-50 p-4 text-green-800 dark:bg-green-900/20 dark:text-green-400"
        >
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
            <div className="min-w-0">
                <p className="font-semibold">{title}</p>
                <p className="text-sm opacity-80">{detail}</p>
                {code && (
                    <p className="mt-2 inline-block rounded-md bg-white/70 px-2 py-1 font-mono text-base font-semibold tracking-widest text-green-900 dark:bg-black/20 dark:text-green-300">
                        {code}
                    </p>
                )}
            </div>
        </div>
    );
}

function lastCheckInBanner(attendance: IAttendance | null, label: string) {
    if (!attendance) return null;
    const o = attendance.officer;
    const name = o ? `${o.firstName} ${o.lastName}`.trim() : `${label} checked in`;
    const role = [o?.position, o?.dila].filter(Boolean).join(" · ");
    const time = format(new Date(attendance.checkInTime), "h:mm a");
    return (
        <SuccessBanner
            title={`${name} checked in`}
            detail={[role, time].filter(Boolean).join(" — ")}
            code={attendance.registered ? o?.uniqueCode : undefined}
        />
    );
}

/** Code field: the operator types only the number after MKA-OYO-. */
function CodeEntry({
    disabled,
    pending,
    onSubmit,
}: {
    disabled: boolean;
    pending: boolean;
    onSubmit: (code: string, reset: () => void) => void;
}) {
    const [value, setValue] = React.useState("");
    const inputRef = React.useRef<HTMLInputElement>(null);
    const refocus = React.useRef(false);

    // The input is disabled while a check-in is pending, so focus it again
    // once the request settles, ready for the next person in the queue.
    React.useEffect(() => {
        if (!pending && refocus.current) {
            refocus.current = false;
            inputRef.current?.focus();
        }
    }, [pending]);

    const reset = () => {
        setValue("");
        refocus.current = true;
        inputRef.current?.focus();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const code = normalizeOfficerCode(value);
        if (code) onSubmit(code, reset);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <Label htmlFor="checkin-code" className="flex items-center gap-2">
                <KeyRound className="size-4 text-muted-foreground" />
                Attendance code
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
                <div
                    className={cn(
                        "flex h-12 flex-1 items-center overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring",
                        (disabled || pending) && "opacity-50"
                    )}
                >
                    <span className="select-none border-r border-input bg-muted px-3 font-mono text-base leading-[3rem] tracking-wider text-muted-foreground">
                        {OFFICER_CODE_PREFIX}
                    </span>
                    <input
                        ref={inputRef}
                        id="checkin-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="28"
                        value={value}
                        onChange={(e) => setValue(e.target.value.toUpperCase())}
                        className="h-full w-full min-w-0 flex-1 bg-transparent px-3 font-mono text-lg tracking-widest text-foreground outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed"
                        disabled={disabled || pending}
                        autoFocus
                    />
                </div>
                <Button
                    type="submit"
                    className="h-12 sm:w-36"
                    disabled={disabled || !value.trim() || pending}
                >
                    {pending ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                        <UserCheck className="mr-2 size-4" />
                    )}
                    Check In
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                Just the number is enough (e.g. 28 for {OFFICER_CODE_PREFIX}028).
            </p>
        </form>
    );
}

/** Name search for people who forgot their code. */
function PersonSearch({
    people,
    checkedIn,
    disabled,
    pending,
    onPick,
    placeholder,
}: {
    people: IOfficer[];
    checkedIn: Set<string>;
    disabled: boolean;
    pending: boolean;
    onPick: (person: IOfficer) => void;
    placeholder: string;
}) {
    const [query, setQuery] = React.useState("");
    const results = React.useMemo(
        () =>
            query.trim().length < 2
                ? []
                : people.filter((p) => matchesQuery(p, query)).slice(0, 6),
        [people, query]
    );

    return (
        <div className="space-y-2">
            <Label htmlFor="checkin-search" className="flex items-center gap-2">
                <Search className="size-4 text-muted-foreground" />
                Forgot the code? Search by name
            </Label>
            <Input
                id="checkin-search"
                type="search"
                autoComplete="off"
                placeholder={placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={disabled}
                className={FIELD}
            />
            {query.trim().length >= 2 && (
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {results.length === 0 && (
                        <li className="p-3 text-sm text-muted-foreground">
                            No match for &ldquo;{query}&rdquo;
                        </li>
                    )}
                    {results.map((person) => {
                        const done = checkedIn.has(String(person._id));
                        return (
                            <li
                                key={person._id}
                                className="flex items-center justify-between gap-3 p-3"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-foreground">
                                        {person.firstName} {person.lastName}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {[person.position, person.dila, person.uniqueCode]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                </div>
                                {done ? (
                                    <Badge variant="secondary" className="shrink-0">
                                        Checked in
                                    </Badge>
                                ) : (
                                    <Button
                                        type="button"
                                        size="sm"
                                        className="h-9 shrink-0"
                                        disabled={disabled || pending || !person.uniqueCode}
                                        onClick={() => {
                                            onPick(person);
                                            setQuery("");
                                        }}
                                    >
                                        Check in
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

function FingerprintNote() {
    return (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Fingerprint className="size-4" strokeWidth={1.5} />
            Fingerprint check-in is coming soon.
        </p>
    );
}

function Panel({ children }: { children: React.ReactNode }) {
    return (
        <div className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
            {children}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Officer / Dila Qaid
// ---------------------------------------------------------------------------

function OfficerPanel({
    meetingId,
    disabled,
    officers,
    checkedIn,
}: {
    meetingId: string;
    disabled: boolean;
    officers: IOfficer[];
    checkedIn: Set<string>;
}) {
    const mutation = useCheckIn();
    const [last, setLast] = React.useState<IAttendance | null>(null);

    const checkIn = (uniqueCode: string, onDone?: () => void) =>
        mutation.mutate(
            { meetingId, uniqueCode },
            {
                onSuccess: (data) => {
                    setLast(data);
                    onDone?.();
                },
            }
        );

    return (
        <Panel>
            {lastCheckInBanner(last, "Officer")}
            <CodeEntry
                disabled={disabled}
                pending={mutation.isPending}
                onSubmit={(code, reset) => checkIn(code, reset)}
            />
            <PersonSearch
                people={officers}
                checkedIn={checkedIn}
                disabled={disabled}
                pending={mutation.isPending}
                onPick={(p) => checkIn(p.uniqueCode)}
                placeholder="e.g. Olajide, Tajneed, Monatan"
            />
            <FingerprintNote />
        </Panel>
    );
}

// ---------------------------------------------------------------------------
// Mulk member
// ---------------------------------------------------------------------------

const EMPTY_MULK = {
    firstName: "",
    lastName: "",
    phoneNumber: "",
    position: "",
    email: "",
    dila: "",
};

function MulkPanel({
    meetingId,
    disabled,
    mulkMembers,
    checkedIn,
}: {
    meetingId: string;
    disabled: boolean;
    mulkMembers: IOfficer[];
    checkedIn: Set<string>;
}) {
    const codeMutation = useMulkCheckIn();
    const walkInMutation = useMulkWalkIn();
    const pending = codeMutation.isPending || walkInMutation.isPending;

    // Most mulk visitors have no code until their first visit.
    const [hasCode, setHasCode] = React.useState(mulkMembers.length > 0);
    const [form, setForm] = React.useState({ ...EMPTY_MULK });
    const [last, setLast] = React.useState<IAttendance | null>(null);

    const setField = (key: keyof typeof form, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const checkInByCode = (uniqueCode: string, onDone?: () => void) =>
        codeMutation.mutate(
            { meetingId, uniqueCode },
            {
                onSuccess: (data) => {
                    setLast(data);
                    onDone?.();
                },
            }
        );

    const canRegister =
        form.firstName.trim() && form.lastName.trim() && form.phoneNumber.trim();

    const handleWalkIn = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canRegister) return;
        walkInMutation.mutate(
            {
                meetingId,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                phoneNumber: form.phoneNumber.trim(),
                position: form.position.trim() || undefined,
                email: form.email.trim() || undefined,
                dila: form.dila.trim() || undefined,
            },
            {
                onSuccess: (data) => {
                    setLast(data);
                    setForm({ ...EMPTY_MULK });
                },
            }
        );
    };

    return (
        <Panel>
            {lastCheckInBanner(last, "Mulk member")}
            {last?.registered && (
                <p className="-mt-2 text-xs text-muted-foreground">
                    Give them this code for future meetings.
                </p>
            )}

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/50 p-1">
                {[
                    { value: true, label: "Has a code" },
                    { value: false, label: "First visit" },
                ].map((opt) => (
                    <button
                        key={opt.label}
                        type="button"
                        onClick={() => setHasCode(opt.value)}
                        className={cn(
                            "h-10 rounded-md text-sm font-medium transition-colors",
                            hasCode === opt.value
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {hasCode ? (
                <>
                    <CodeEntry
                        disabled={disabled}
                        pending={pending}
                        onSubmit={(code, reset) => checkInByCode(code, reset)}
                    />
                    {mulkMembers.length > 0 && (
                        <PersonSearch
                            people={mulkMembers}
                            checkedIn={checkedIn}
                            disabled={disabled}
                            pending={pending}
                            onPick={(p) => checkInByCode(p.uniqueCode)}
                            placeholder="Search registered mulk members"
                        />
                    )}
                </>
            ) : (
                <form onSubmit={handleWalkIn} className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        Registers the mulk member and gives them a code to use next
                        time. If they have visited before, their phone number finds
                        their existing record.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <TextField id="mulk-first" label="First name" required value={form.firstName} onChange={(v) => setField("firstName", v)} disabled={disabled || pending} />
                        <TextField id="mulk-last" label="Last name" required value={form.lastName} onChange={(v) => setField("lastName", v)} disabled={disabled || pending} />
                        <TextField id="mulk-phone" label="Phone number" type="tel" required value={form.phoneNumber} onChange={(v) => setField("phoneNumber", v)} disabled={disabled || pending} />
                        <TextField id="mulk-position" label="Office held (Mulk)" placeholder="e.g. Mohtamim Tajneed" value={form.position} onChange={(v) => setField("position", v)} disabled={disabled || pending} />
                        <TextField id="mulk-dila" label="Dila / Ilaqa" value={form.dila} onChange={(v) => setField("dila", v)} disabled={disabled || pending} />
                        <TextField id="mulk-email" label="Email" type="email" value={form.email} onChange={(v) => setField("email", v)} disabled={disabled || pending} />
                    </div>
                    <Button
                        type="submit"
                        className="h-11 w-full"
                        disabled={disabled || !canRegister || pending}
                    >
                        {walkInMutation.isPending ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                        ) : (
                            <UserPlus className="mr-2 size-4" />
                        )}
                        Register &amp; Check In
                    </Button>
                </form>
            )}
        </Panel>
    );
}

// ---------------------------------------------------------------------------
// Guest / other auxiliary
// ---------------------------------------------------------------------------

function TextField({
    id,
    label,
    value,
    onChange,
    disabled,
    required,
    type = "text",
    placeholder,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
    required?: boolean;
    type?: string;
    placeholder?: string;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>
                {label}
                {!required && (
                    <span className="ml-1 font-normal text-muted-foreground">
                        (optional)
                    </span>
                )}
            </Label>
            <Input
                id={id}
                type={type}
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                required={required}
                className={FIELD}
            />
        </div>
    );
}

const EMPTY_GUEST = {
    firstName: "",
    lastName: "",
    phoneNumber: "",
    purpose: "",
    dila: "",
    state: "",
    email: "",
};

function GuestPanel({
    meetingId,
    disabled,
}: {
    meetingId: string;
    disabled: boolean;
}) {
    const mutation = useGuestCheckIn();
    const [auxiliary, setAuxiliary] = React.useState<AuxiliaryType | null>(null);
    const [form, setForm] = React.useState({ ...EMPTY_GUEST });
    const [showMore, setShowMore] = React.useState(false);
    const [lastName, setLastName] = React.useState<string | null>(null);

    const setField = (key: keyof typeof form, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const canSubmit =
        auxiliary &&
        form.firstName.trim() &&
        form.lastName.trim() &&
        form.phoneNumber.trim();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit || !auxiliary) return;
        const optional = (v: string) => v.trim() || undefined;

        mutation.mutate(
            {
                meetingId,
                auxiliary,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                phoneNumber: form.phoneNumber.trim(),
                purpose: optional(form.purpose),
                dila: optional(form.dila),
                state: optional(form.state),
                email: optional(form.email),
            },
            {
                onSuccess: () => {
                    setLastName(
                        `${form.firstName.trim()} ${form.lastName.trim()} (${AUXILIARY_LABELS[auxiliary]})`
                    );
                    // Keep the auxiliary: groups usually arrive together.
                    setForm({ ...EMPTY_GUEST });
                },
            }
        );
    };

    return (
        <Panel>
            {lastName && (
                <SuccessBanner
                    title={`${lastName} checked in`}
                    detail={format(new Date(), "h:mm a")}
                />
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-foreground">
                        Auxiliary
                    </legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {AUXILIARY_ORDER.map((aux) => (
                            <button
                                key={aux}
                                type="button"
                                aria-pressed={auxiliary === aux}
                                onClick={() => setAuxiliary(aux)}
                                disabled={disabled || mutation.isPending}
                                className={cn(
                                    "h-11 rounded-lg border px-3 text-sm font-medium transition-colors",
                                    auxiliary === aux
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                                )}
                            >
                                {AUXILIARY_LABELS[aux]}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField id="guest-first" label="First name" required value={form.firstName} onChange={(v) => setField("firstName", v)} disabled={disabled || mutation.isPending} />
                    <TextField id="guest-last" label="Last name" required value={form.lastName} onChange={(v) => setField("lastName", v)} disabled={disabled || mutation.isPending} />
                    <TextField id="guest-phone" label="Phone number" type="tel" required value={form.phoneNumber} onChange={(v) => setField("phoneNumber", v)} disabled={disabled || mutation.isPending} />
                    <TextField id="guest-purpose" label="Role / reason for visit" placeholder="e.g. Zaim Ansarullah, Observer" value={form.purpose} onChange={(v) => setField("purpose", v)} disabled={disabled || mutation.isPending} />
                </div>

                <button
                    type="button"
                    onClick={() => setShowMore((v) => !v)}
                    className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
                    aria-expanded={showMore}
                >
                    <ChevronDown
                        className={cn("size-4 transition-transform", showMore && "rotate-180")}
                    />
                    More details
                </button>
                {showMore && (
                    <div className="grid gap-4 sm:grid-cols-3">
                        <TextField id="guest-dila" label="Dila / Jama'at" value={form.dila} onChange={(v) => setField("dila", v)} disabled={disabled || mutation.isPending} />
                        <TextField id="guest-state" label="State" value={form.state} onChange={(v) => setField("state", v)} disabled={disabled || mutation.isPending} />
                        <TextField id="guest-email" label="Email" type="email" value={form.email} onChange={(v) => setField("email", v)} disabled={disabled || mutation.isPending} />
                    </div>
                )}

                <Button
                    type="submit"
                    className="h-11 w-full"
                    disabled={disabled || !canSubmit || mutation.isPending}
                >
                    {mutation.isPending ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                        <UserPlus className="mr-2 size-4" />
                    )}
                    {auxiliary ? `Check In ${AUXILIARY_LABELS[auxiliary]} Guest` : "Select an auxiliary"}
                </Button>
            </form>
        </Panel>
    );
}

// ---------------------------------------------------------------------------
// Live summary
// ---------------------------------------------------------------------------

function MeetingCounts({
    meeting,
}: {
    meeting: IMeeting;
}) {
    const { data: stats } = useMeetingStatsBreakdown(meeting.id);
    if (!stats) return null;

    const present = (r: { present: number; late: number }) => r.present + r.late;
    const expected = meeting.expectedAttendees?.length ?? 0;
    const guestDetail = Object.entries(stats.guestsByAuxiliary ?? {})
        .map(([aux, n]) => `${n} ${auxiliaryLabel(aux)}`)
        .join(", ");

    const items = [
        {
            label: "Officers",
            value: present(stats.officers),
            hint: expected ? `of ${expected} expected` : undefined,
        },
        { label: "Dila Qaids", value: present(stats.dilaQaids) },
        { label: "Mulk", value: present(stats.mulk) },
        { label: "Guests", value: present(stats.guests), hint: guestDetail || undefined },
    ];

    return (
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {items.map((item) => (
                <div key={item.label} className="rounded-lg bg-muted/50 px-3 py-2">
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="text-lg font-semibold tabular-nums text-foreground">
                        {item.value}
                    </dd>
                    {item.hint && (
                        <dd className="truncate text-[11px] text-muted-foreground" title={item.hint}>
                            {item.hint}
                        </dd>
                    )}
                </div>
            ))}
        </dl>
    );
}

type CheckInRow = { record: IBreakdownAttendance; role: string };

function RecentCheckIns({ rows }: { rows: CheckInRow[] }) {
    if (rows.length === 0) return null;

    return (
        <div className="rounded-xl border border-border bg-card">
            <h3 className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
                Recent check-ins
            </h3>
            <ul className="divide-y divide-border">
                {rows.map(({ record, role }) => {
                    const user = attendeeOf(record);
                    const name = user
                        ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()
                        : "Unknown";
                    return (
                        <li key={record._id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-foreground">{name}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {user?.position || user?.purpose || role}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Badge variant="outline" className="hidden sm:inline-flex">
                                    {role}
                                </Badge>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {format(new Date(record.checkInTime), "h:mm a")}
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function CheckInPage() {
    const { data: meetingsData, isLoading: meetingsLoading } = useMeetings({
        page: 1,
        limit: 100,
    });
    const meetings = React.useMemo(() => meetingsData?.data ?? [], [meetingsData]);

    const { data: allOfficers = [] } = useQuery({
        queryKey: ["officers"],
        queryFn: officerService.getAll,
        staleTime: 5 * 60 * 1000,
    });
    const officers = React.useMemo(
        () => allOfficers.filter((o) => !o.isMulk),
        [allOfficers]
    );
    const mulkMembers = React.useMemo(
        () => allOfficers.filter((o) => o.isMulk),
        [allOfficers]
    );

    const [selectedMeetingId, setSelectedMeetingId] = React.useState<string>("");
    const [mode, setMode] = React.useState<CheckInMode>("officer");

    React.useEffect(() => {
        if (meetings.length > 0 && !selectedMeetingId) {
            const meeting = pickDefaultMeeting(meetings);
            if (meeting) setSelectedMeetingId(meeting.id);
        }
    }, [meetings, selectedMeetingId]);

    const selectedMeeting = meetings.find((m) => m.id === selectedMeetingId);
    const noMeeting = !selectedMeetingId;
    const cancelled = selectedMeeting && statusKey(selectedMeeting.status) === "cancelled";

    const { data: breakdown } = useMeetingBreakdown(selectedMeetingId || undefined);

    const { checkedIn, recent } = React.useMemo(() => {
        const ids = new Set<string>();
        const rows: CheckInRow[] = [];
        if (breakdown) {
            const groups: [IBreakdownAttendance[], string][] = [
                [breakdown.officers, "Officer"],
                [breakdown.dilaQaids, "Dila Qaid"],
                [breakdown.mulk, "Mulk"],
                [breakdown.guests, "Guest"],
            ];
            for (const [records, role] of groups) {
                for (const record of records ?? []) {
                    if (record.status === AttendanceStatus.ABSENT) continue;
                    ids.add(attendeeId(record));
                    const aux = attendeeOf(record)?.auxiliary;
                    rows.push({ record, role: role === "Guest" && aux ? auxiliaryLabel(aux) : role });
                }
            }
        }
        rows.sort(
            (a, b) =>
                new Date(b.record.checkInTime).getTime() -
                new Date(a.record.checkInTime).getTime()
        );
        return { checkedIn: ids, recent: rows.slice(0, 8) };
    }, [breakdown]);

    if (meetingsLoading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const disabled = noMeeting || !!cancelled;

    return (
        <div className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    Meeting Check-In
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Officers, Dila Qaids, mulk members, and guests from other auxiliaries
                </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <Label htmlFor="checkin-meeting" className="section-header">
                    Meeting
                </Label>
                <Select value={selectedMeetingId} onValueChange={setSelectedMeetingId}>
                    <SelectTrigger id="checkin-meeting" className="mt-2 h-11 w-full">
                        <SelectValue placeholder="Select a meeting..." />
                    </SelectTrigger>
                    <SelectContent className="max-w-[calc(100vw-2rem)]">
                        {meetings.map((meeting) => (
                            <SelectItem key={meeting.id} value={meeting.id}>
                                <span className="block truncate">
                                    {meeting.title}
                                    <span className="text-muted-foreground">
                                        {" "}· {format(new Date(meeting.date), "EEE d MMM yyyy")}
                                    </span>
                                </span>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {selectedMeeting && (
                    <>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <span>{format(new Date(selectedMeeting.date), "EEEE, d MMMM yyyy")}</span>
                            <span>{selectedMeeting.location}</span>
                            <Badge
                                variant="outline"
                                className={cn(
                                    "capitalize",
                                    statusKey(selectedMeeting.status) === "ongoing" &&
                                        "border-primary/50 bg-primary/10 text-primary",
                                    statusKey(selectedMeeting.status) === "scheduled" &&
                                        "border-blue-500/50 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                )}
                            >
                                {statusKey(selectedMeeting.status)}
                            </Badge>
                        </div>
                        <MeetingCounts meeting={selectedMeeting} />
                    </>
                )}
                {cancelled && (
                    <p className="mt-3 text-sm text-destructive">
                        This meeting was cancelled. Select another meeting to check people in.
                    </p>
                )}
            </div>

            {meetings.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-8 text-center">
                    <p className="text-muted-foreground">
                        No meetings found. Create a meeting first to start checking in
                        attendees.
                    </p>
                </div>
            ) : (
                <>
                    <div
                        role="tablist"
                        aria-label="Who is checking in"
                        className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/40 p-1"
                    >
                        {MODES.map(({ value, label, short, icon: Icon }) => (
                            <button
                                key={value}
                                type="button"
                                role="tab"
                                aria-selected={mode === value}
                                onClick={() => setMode(value)}
                                className={cn(
                                    "flex h-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium transition-colors",
                                    mode === value
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Icon className="size-4 shrink-0" />
                                <span className="sm:hidden">{short}</span>
                                <span className="hidden sm:inline">{label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Remount per mode/meeting to reset local state */}
                    {mode === "officer" && (
                        <OfficerPanel
                            key={`officer-${selectedMeetingId}`}
                            meetingId={selectedMeetingId}
                            disabled={disabled}
                            officers={officers}
                            checkedIn={checkedIn}
                        />
                    )}
                    {mode === "mulk" && (
                        <MulkPanel
                            key={`mulk-${selectedMeetingId}`}
                            meetingId={selectedMeetingId}
                            disabled={disabled}
                            mulkMembers={mulkMembers}
                            checkedIn={checkedIn}
                        />
                    )}
                    {mode === "guest" && (
                        <GuestPanel
                            key={`guest-${selectedMeetingId}`}
                            meetingId={selectedMeetingId}
                            disabled={disabled}
                        />
                    )}

                    <RecentCheckIns rows={recent} />
                </>
            )}
        </div>
    );
}
