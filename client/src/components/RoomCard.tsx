import { clsx } from "../lib/utils";
import { useBackground } from "./Background";

export function RoomCard(props: {
    title: string;
    subtitle?: string;
    right?: React.ReactNode;
    children?: React.ReactNode;
}) {
    const { mode } = useBackground();

    // Translucent if random image, Opaque if solid color
    const containerClass = mode === "slideshow"
        ? "bg-white/80 backdrop-blur-md border border-white/40 shadow-sm"
        : "bg-white border border-neutral-200 shadow-sm";

    return (
        <div className={clsx("rounded-2xl transition-all duration-300", containerClass)}>
            <div className="p-4 flex items-start justify-between gap-3">
                <div>
                    <div className="text-base font-semibold">{props.title}</div>
                    {props.subtitle ? <div className="text-sm text-neutral-600">{props.subtitle}</div> : null}
                </div>
                {props.right}
            </div>
            {props.children ? <div className="px-4 pb-4">{props.children}</div> : null}
        </div>
    );
}
