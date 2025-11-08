import React, { useState } from 'react';
import { useEmergencyAlerts } from '../hooks/useEmergencyAlerts';
import { AlertTriangle, X, MapPin } from 'lucide-react';

/**
 * Component to display emergency alerts as a banner
 */
export const EmergencyAlertBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const { recentAlerts } = useEmergencyAlerts();

  // Filter out dismissed alerts
  const activeAlerts = recentAlerts.filter(alert => !dismissed.has(alert.id));

  // Get the most recent alert
  const currentAlert = activeAlerts[0];

  const handleDismiss = (alertId: string) => {
    setDismissed(prev => new Set([...prev, alertId]));
  };

  if (!currentAlert) {
    return null;
  }

  const bgColor = currentAlert.priority === 'critical' 
    ? 'bg-red-600' 
    : 'bg-orange-500';

  const pulseAnimation = currentAlert.priority === 'critical' 
    ? 'animate-pulse' 
    : '';

  return (
    <div className={`${bgColor} ${pulseAnimation} text-white shadow-lg`}>
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-lg">
                  {currentAlert.title}
                </h3>
                {currentAlert.priority === 'critical' && (
                  <span className="px-2 py-0.5 bg-white text-red-600 text-xs font-bold rounded">
                    CRITICAL
                  </span>
                )}
              </div>
              <p className="text-sm opacity-95 mb-2">
                {currentAlert.message}
              </p>
              {currentAlert.location && (
                <div className="flex items-center gap-1 text-sm opacity-90">
                  <MapPin className="w-4 h-4" />
                  <span>
                    {currentAlert.location.block}, Floor {currentAlert.location.floor}
                    {currentAlert.location.room && `, Room ${currentAlert.location.room}`}
                    {currentAlert.location.area && `, ${currentAlert.location.area}`}
                  </span>
                </div>
              )}
              {currentAlert.emergencyType && (
                <div className="mt-1 text-xs opacity-90">
                  Type: <span className="font-semibold">{currentAlert.emergencyType}</span>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => handleDismiss(currentAlert.id)}
            className="flex-shrink-0 p-1 hover:bg-white/20 rounded transition-colors"
            aria-label="Dismiss alert"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {activeAlerts.length > 1 && (
          <div className="mt-2 text-xs opacity-90">
            +{activeAlerts.length - 1} more emergency alert{activeAlerts.length > 2 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyAlertBanner;
