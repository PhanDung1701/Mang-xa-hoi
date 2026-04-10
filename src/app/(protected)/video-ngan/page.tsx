import { VideoNganView } from "@/components/shorts/video-ngan-view";

export default function VideoNganPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Video ngắn</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Cuộn dọc trong khung để chuyển video. Video sẽ tự phát khi vào khung nhìn (thường cần bật tiếng thủ công trên
        trình duyệt).
      </p>
      <VideoNganView />
    </div>
  );
}
