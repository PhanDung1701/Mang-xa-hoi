"use client";

import { useState } from "react";
import { ShortsFeed } from "./shorts-feed";
import { ShortUploader } from "./short-uploader";

export function VideoNganView() {
  const [refresh, setRefresh] = useState(0);
  return (
    <div className="space-y-8">
      <ShortUploader onDone={() => setRefresh((x) => x + 1)} />
      <ShortsFeed refreshTrigger={refresh} />
    </div>
  );
}
