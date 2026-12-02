import React from 'react';

export const AmbientMesh: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Top-Left Electric Lime Light Source for Glass Refraction */}
      <div 
        className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full opacity-20 blur-[110px]"
        style={{ background: 'radial-gradient(circle, #C6FF00 0%, transparent 70%)' }}
      />
      
      {/* Center-Right Subtle Emerald/White Glow */}
      <div 
        className="absolute top-[35%] -right-32 w-[420px] h-[420px] rounded-full opacity-15 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #A3E635 0%, transparent 70%)' }}
      />

      {/* Bottom Ambient Light for Footer & Form Glass */}
      <div 
        className="absolute -bottom-32 left-1/4 w-[500px] h-[500px] rounded-full opacity-15 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #C6FF00 0%, transparent 70%)' }}
      />
    </div>
  );
};
