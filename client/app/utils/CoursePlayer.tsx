import React, { FC, useEffect, useState } from "react";
import axios from "axios";

interface Props { videoUrl: string; title: string; }

const getYouTubeId = (url: string): string | null => {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
};

const Box: FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="absolute inset-0 flex items-center justify-center bg-neutral-900 px-6 text-center">{children}</div>
);

const CoursePlayer: FC<Props> = ({ videoUrl, title }) => {
  const [videoData, setVideoData] = useState({ otp: "", playbackInfo: "" });
  const [failed, setFailed] = useState(false);

  const isHttp = /^https?:\/\//i.test(videoUrl || "");
  const youtubeId = isHttp ? getYouTubeId(videoUrl) : null;
  const isFile = isHttp && /\.(mp4|webm|ogg)(\?.*)?$/i.test(videoUrl);

  useEffect(() => {
    setVideoData({ otp: "", playbackInfo: "" });
    setFailed(false);
    // Chỉ gọi VdoCipher khi videoUrl là Video ID (không phải link http)
    if (videoUrl && !/^https?:\/\//i.test(videoUrl)) {
      axios
          .post(`${process.env.NEXT_PUBLIC_SERVER_URI}/getVdoCipherOTP`, { videoId: videoUrl })
          .then((res) => setVideoData(res.data))
          .catch((err) => { console.log(err); setFailed(true); });
    }
  }, [videoUrl]);

  let content: React.ReactNode;
  if (!videoUrl) {
    content = <Box><span className="text-neutral-400 text-sm">Bài học này chưa có video</span></Box>;
  } else if (youtubeId) {
    content = (
        <iframe
            src={`https://www.youtube.com/embed/${youtubeId}`}
            title={title}
            className="absolute top-0 left-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
        />
    );
  } else if (isFile) {
    content = <video src={videoUrl} controls className="absolute top-0 left-0 w-full h-full bg-black" />;
  } else if (videoData.otp && videoData.playbackInfo !== "") {
    content = (
        <iframe
            src={`https://player.vdocipher.com/v2/?otp=${videoData.otp}&playbackInfo=${videoData.playbackInfo}`}
            className="absolute top-0 left-0 w-full h-full border-0"
            allowFullScreen
            allow="encrypted-media"
        />
    );
  } else if (failed) {
    content = (
        <Box>
        <span className="text-neutral-300 text-sm leading-relaxed">
          Không tải được video. Video ID chưa hợp lệ hoặc chưa cấu hình VdoCipher.
          <br />Hãy dùng link YouTube hoặc link .mp4 cho bài học này.
        </span>
        </Box>
    );
  } else {
    content = <Box><span className="text-white font-mono text-sm tracking-widest animate-pulse">Loading Player...</span></Box>;
  }

  return (
      <div className="w-full h-full relative" style={{ paddingTop: "56.25%" }}>
        {content}
      </div>
  );
};

export default CoursePlayer;
