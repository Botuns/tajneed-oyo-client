  // The API is hosted on Vercel (project tajneed-oyo-api). Set
  // NEXT_PUBLIC_API_URL to point the app at a different API (e.g. local).
  export const API_CONFIG = {
    baseURL: process.env.NEXT_PUBLIC_API_URL || "https://tajneed-oyo-api.vercel.app",
    version: process.env.NEXT_PUBLIC_API_VERSION || "v1",
  };
