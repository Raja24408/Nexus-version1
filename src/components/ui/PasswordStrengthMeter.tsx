import React from 'react';

interface PasswordStrengthMeterProps {
  password: string;
  showRequirements?: boolean;
}

interface PasswordRequirement {
  label: string;
  met: boolean;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ 
  password, 
  showRequirements = true 
}) => {
  // Password requirements
  const requirements: PasswordRequirement[] = [
    {
      label: 'At least 8 characters',
      met: password.length >= 8
    },
    {
      label: 'Contains uppercase letter',
      met: /[A-Z]/.test(password)
    },
    {
      label: 'Contains lowercase letter',
      met: /[a-z]/.test(password)
    },
    {
      label: 'Contains number',
      met: /\d/.test(password)
    },
    {
      label: 'Contains special character',
      met: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    }
  ];

  // Calculate strength score
  const metRequirements = requirements.filter(r => r.met).length;
  const strengthScore = Math.round((metRequirements / requirements.length) * 100);

  // Determine strength level
  let strength: 'weak' | 'fair' | 'good' | 'strong' = 'weak';
  let strengthColor = 'bg-red-500';
  let strengthLabel = 'Weak';
  let strengthBgColor = 'bg-red-50';
  let strengthTextColor = 'text-red-700';

  if (password.length === 0) {
    strength = 'weak';
    strengthLabel = 'No password';
    strengthColor = 'bg-gray-300';
    strengthBgColor = 'bg-gray-50';
    strengthTextColor = 'text-gray-700';
  } else if (metRequirements <= 2) {
    strength = 'weak';
    strengthLabel = 'Weak';
    strengthColor = 'bg-red-500';
    strengthBgColor = 'bg-red-50';
    strengthTextColor = 'text-red-700';
  } else if (metRequirements <= 3) {
    strength = 'fair';
    strengthLabel = 'Fair';
    strengthColor = 'bg-yellow-500';
    strengthBgColor = 'bg-yellow-50';
    strengthTextColor = 'text-yellow-700';
  } else if (metRequirements <= 4) {
    strength = 'good';
    strengthLabel = 'Good';
    strengthColor = 'bg-blue-500';
    strengthBgColor = 'bg-blue-50';
    strengthTextColor = 'text-blue-700';
  } else {
    strength = 'strong';
    strengthLabel = 'Strong';
    strengthColor = 'bg-green-500';
    strengthBgColor = 'bg-green-50';
    strengthTextColor = 'text-green-700';
  }

  return (
    <div className="space-y-2">
      {/* Strength Bar */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-gray-700">Password Strength</label>
          <span className={`text-xs font-semibold px-2 py-1 rounded ${strengthBgColor} ${strengthTextColor}`}>
            {strengthLabel}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${strengthColor}`}
            style={{ width: `${strengthScore}%` }}
          />
        </div>
      </div>

      {/* Requirements List */}
      {showRequirements && (
        <div className="space-y-1 pt-2">
          <p className="text-xs font-medium text-gray-600">Password must contain:</p>
          <div className="space-y-1">
            {requirements.map((req, index) => (
              <div key={index} className="flex items-center text-xs">
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full mr-2 flex-shrink-0 ${
                    req.met
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {req.met ? (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    '×'
                  )}
                </span>
                <span className={req.met ? 'text-green-700' : 'text-gray-600'}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strength Tip */}
      {password.length > 0 && strength !== 'strong' && (
        <div className={`text-xs p-2 rounded ${strengthBgColor} ${strengthTextColor}`}>
          {strength === 'weak' && 'Your password is too weak. Add uppercase letters, numbers, and special characters.'}
          {strength === 'fair' && 'Your password is fair. Adding a special character would make it stronger.'}
          {strength === 'good' && 'Your password is good. Consider adding a special character for maximum strength.'}
        </div>
      )}

      {strength === 'strong' && password.length > 0 && (
        <div className="text-xs p-2 rounded bg-green-50 text-green-700">
          ✓ Excellent! Your password is strong and secure.
        </div>
      )}
    </div>
  );
};
