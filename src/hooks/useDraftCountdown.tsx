import { useState, useEffect } from 'react';

interface CountdownResult {
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  totalSeconds: number;
}

export const useDraftCountdown = (expiresAt: string | null): CountdownResult => {
  const [countdown, setCountdown] = useState<CountdownResult>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
    totalSeconds: 0,
  });

  useEffect(() => {
    if (!expiresAt) {
      setCountdown({ hours: 0, minutes: 0, seconds: 0, isExpired: true, totalSeconds: 0 });
      return;
    }

    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiresAt).getTime();
      const difference = expiry - now;

      if (difference <= 0) {
        return { hours: 0, minutes: 0, seconds: 0, isExpired: true, totalSeconds: 0 };
      }

      const totalSeconds = Math.floor(difference / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      return { hours, minutes, seconds, isExpired: false, totalSeconds };
    };

    setCountdown(calculateTimeLeft());

    const interval = setInterval(() => {
      setCountdown(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  return countdown;
};

export const formatCountdown = (countdown: CountdownResult): string => {
  if (countdown.isExpired) return '00:00:00';
  
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`;
};
