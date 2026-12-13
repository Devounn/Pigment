import { ColorizerSection } from './components/ColorizerSection';
import { CursorPigment } from './components/CursorPigment';
import { HeroSection } from './components/HeroSection';

export default function App() {
  return (
    <div className="darkroom-bg relative min-h-screen text-[#F2EFE9]">
      <CursorPigment />
      <main className="relative z-10">
        <HeroSection />
        <ColorizerSection />
      </main>
    </div>
  );
}
