import { ASSETS } from '../../utils/constants';

export function AmbientBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10 siims-backdrop-canvas overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Reference Prussian-cerulean embossed floral background texture */}
      <img
        src={ASSETS.russianFrameBg}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-[0.42] animate-wave-float"
      />

      {/* Luminous cerulean & spun-gold radial atmosphere */}
      <div
        className="absolute -top-28 left-[18%] w-[520px] h-[520px] rounded-full blur-3xl animate-orbit-slow"
        style={{
          background:
            'radial-gradient(circle, rgba(10, 130, 201, 0.38) 0%, rgba(10, 130, 201, 0) 70%)',
        }}
      />
      <div
        className="absolute top-[28%] -right-24 w-[480px] h-[480px] rounded-full blur-3xl animate-orbit-slow"
        style={{
          animationDelay: '3s',
          background:
            'radial-gradient(circle, rgba(244, 196, 58, 0.24) 0%, rgba(244, 196, 58, 0) 68%)',
        }}
      />
      <div
        className="absolute -bottom-32 left-[8%] w-[540px] h-[540px] rounded-full blur-3xl animate-orbit-slow"
        style={{
          animationDelay: '5.5s',
          background:
            'radial-gradient(circle, rgba(9, 122, 192, 0.34) 0%, rgba(9, 122, 192, 0) 70%)',
        }}
      />

      {/* Subtle golden starlight embroidery glints */}
      <span
        className="absolute top-[18%] left-[14%] w-1.5 h-1.5 bg-amber-100 rotate-45 animate-glint"
        style={{ boxShadow: '0 0 14px 3px rgba(255, 242, 166, 0.78)' }}
      />
      <span
        className="absolute top-[42%] right-[12%] w-2 h-2 bg-amber-100 rotate-45 animate-glint"
        style={{
          animationDelay: '1.8s',
          boxShadow: '0 0 16px 4px rgba(255, 242, 166, 0.85)',
        }}
      />
      <span
        className="absolute bottom-[20%] left-[28%] w-1.5 h-1.5 bg-amber-100 rotate-45 animate-glint"
        style={{
          animationDelay: '3.2s',
          boxShadow: '0 0 12px 3px rgba(255, 242, 166, 0.72)',
        }}
      />
    </div>
  );
}
