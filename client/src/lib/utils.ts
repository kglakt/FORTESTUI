export function clsx(...parts: Array<string | false | null | undefined>) {
    return parts.filter(Boolean).join(" ");
}

/**
 * Detect avatar type: "image" (URL path), "emoji", or "none"
 */
export function getAvatarType(avatar: string | null | undefined): "image" | "emoji" | "none" {
    if (!avatar) return "none";
    // Image paths start with "/" or "http"
    if (avatar.startsWith("/") || avatar.startsWith("http")) return "image";
    // Everything else (emoji strings, single characters, etc.)
    return "emoji";
}

export function formatName(username: string, displayName?: string | null) {
    return displayName?.trim() ? displayName : username;
}

export const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.addEventListener("load", () => resolve(image));
        image.addEventListener("error", (error) => reject(error));
        image.setAttribute("crossOrigin", "anonymous"); // needed to avoid cross-origin issues on CodeSandbox
        image.src = url;
    });

export async function getCroppedImg(
    imageSrc: string,
    pixelCrop: { x: number; y: number; width: number; height: number },
    outputSize = 256
): Promise<string> {
    const image = await createImage(imageSrc);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("No 2d context");
    }

    canvas.width = outputSize;
    canvas.height = outputSize;

    // Draw the cropped image onto the canvas, resizing it to outputSize
    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        outputSize,
        outputSize
    );

    // As Base64 string
    return canvas.toDataURL("image/webp", 0.85);
}
