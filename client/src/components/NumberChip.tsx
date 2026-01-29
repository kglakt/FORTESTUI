import { clsx } from "../lib/utils";

export function NumberChip(props: { n: number; active?: boolean }) {
    return (
        <div
            className={clsx(
                "h-9 w-9 rounded-full flex items-center justify-center border text-sm font-semibold",
                props.active
                    ? "border-kido-red-600 bg-kido-red-600 text-white shadow"
                    : "border-neutral-200 bg-white text-neutral-900"
            )}
            aria-label={`Số ${props.n}`}
        >
            {props.n}
        </div>
    );
}
