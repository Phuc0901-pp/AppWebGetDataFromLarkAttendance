import React, { useEffect, useState } from 'react';
import './SakuraAnimation.css';

interface PetalConfig {
  id: number;
  left: string;
  size: string;
  fallDuration: string;
  fallDelay: string;
  swayDuration: string;
  swayDelay: string;
}

const SakuraAnimation: React.FC = () => {
  const [petals, setPetals] = useState<PetalConfig[]>([]);

  useEffect(() => {
    // Generate 35 random petals
    const newPetals: PetalConfig[] = Array.from({ length: 35 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}vw`,
      size: `${Math.random() * 10 + 8}px`, // 8px to 18px
      fallDuration: `${Math.random() * 10 + 10}s`, // 10s to 20s
      fallDelay: `-${Math.random() * 20}s`, // Start at different times
      swayDuration: `${Math.random() * 3 + 2}s`, // 2s to 5s
      swayDelay: `-${Math.random() * 5}s`,
    }));
    setPetals(newPetals);
  }, []);

  return (
    <div className="sakura-container">
      {petals.map((petal) => (
        <div
          key={petal.id}
          className="sakura-petal"
          style={{
            left: petal.left,
            width: petal.size,
            height: petal.size,
            animationDuration: `${petal.fallDuration}, ${petal.swayDuration}`,
            animationDelay: `${petal.fallDelay}, ${petal.swayDelay}`,
          }}
        />
      ))}
    </div>
  );
};

export default React.memo(SakuraAnimation);
