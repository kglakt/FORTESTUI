import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { getCroppedImg } from "../lib/utils";
import { Button } from "./Button";

type Props = {
    imageSrc: string;
    onCancel: () => void;
    onCrop: (croppedBase64: string) => void;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void; // Allow re-selecting file
};

export function ImageCropper({ imageSrc, onCancel, onCrop, onFileChange }: Props) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const onCropComplete = useCallback((_: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleSave = async () => {
        if (!croppedAreaPixels) return;
        setLoading(true);
        try {
            const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
            onCrop(croppedImage);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-4">
            <div className="relative w-full max-w-lg h-[400px] bg-neutral-800 rounded-2xl overflow-hidden shadow-2xl">
                <Cropper
                    image={imageSrc}
                    crop={crop}
                    zoom={zoom}
                    aspect={1}
                    cropShape="round"
                    showGrid={false}
                    onCropChange={setCrop}
                    onCropComplete={onCropComplete}
                    onZoomChange={setZoom}
                />
            </div>

            <div className="mt-4 w-full max-w-lg space-y-4 bg-white p-4 rounded-xl">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Zoom</span>
                    <input
                        type="range"
                        value={zoom}
                        min={1}
                        max={3}
                        step={0.1}
                        aria-labelledby="Zoom"
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1"
                    />
                </div>

                <div className="flex gap-2 justify-end">
                    <label className="cursor-pointer px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200">
                        Chọn ảnh khác
                        <input type="file" className="hidden" accept="image/*" onChange={onFileChange} />
                    </label>
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 text-sm font-medium text-neutral-600 hover:text-neutral-800"
                    >
                        Hủy
                    </button>
                    <Button onClick={handleSave} disabled={loading}>
                        {loading ? "Đang xử lý..." : "Cắt & Lưu"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
