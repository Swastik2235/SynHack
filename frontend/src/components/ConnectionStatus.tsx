import React from 'react';
import { useSocket } from '../contexts/SocketContext';
import { Wifi, WifiOff } from 'lucide-react';

interface ConnectionStatusProps {
  showLabel?: boolean;
  className?: string;
}

/**
 * Component to display real-time WebSocket connection status
 */
export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ 
  showLabel = true,
  className = ''
}) => {
  const { isConnected } = useSocket();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {isConnected ? (
        <>
          <Wifi className="w-4 h-4 text-green-500" />
          {showLabel && (
            <span className="text-sm text-green-600 font-medium">
              Connected
            </span>
          )}
        </>
      ) : (
        <>
          <WifiOff className="w-4 h-4 text-red-500" />
          {showLabel && (
            <span className="text-sm text-red-600 font-medium">
              Disconnected
            </span>
          )}
        </>
      )}
    </div>
  );
};

export default ConnectionStatus;
