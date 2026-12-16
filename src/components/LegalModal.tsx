import React, { useEffect } from 'react';
import { FileText, ShieldCheck, Sparkles, X } from 'lucide-react';

export type LegalTab = 'about' | 'privacy' | 'terms';

interface LegalModalProps {
  tab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ tab, onChangeTab, onClose }) => {
  useEffect(() => {
    if (!tab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, tab]);

  if (!tab) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="glass-panel animate-float-up relative flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Tabs */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeTab('about')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                tab === 'about'
                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 서비스 소개
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('privacy')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                tab === 'privacy'
                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" /> 개인정보처리방침
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('terms')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                tab === 'terms'
                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> 이용약관
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5 text-xs leading-relaxed text-slate-300">
          {tab === 'about' && (
            <>
              <h3 className="text-base font-extrabold text-white">SPEC LAB — 인간 피지컬 측정소</h3>
              <p>
                SPEC LAB은 별도의 앱 설치나 회원가입 없이 브라우저에서 즉시 즐길 수 있는{' '}
                <strong className="text-white">5종 인지·반응 피지컬 측정 웹 서비스</strong>입니다.
              </p>
              <div className="space-y-2 rounded-2xl bg-white/[0.04] p-3.5">
                <p className="font-bold text-cyan-300">측정 종목 및 공정성 설계</p>
                <ul className="list-disc space-y-1 pl-4 text-slate-300">
                  <li>
                    <strong>반응속도(ms):</strong> 고정밀 브라우저 타이머(<code>performance.now()</code>)와
                    터치 지연 최소화 이벤트(<code>pointerdown</code>)를 사용하며, 모바일 환경은 하드웨어
                    터치 지연(-28ms)을 티어 산정에 공정하게 보정합니다.
                  </li>
                  <li>
                    <strong>순간 패턴 기억:</strong> 작업 기억(Working Memory) 용량을 3×3부터 5×5까지 단계별로
                    측정합니다.
                  </li>
                  <li>
                    <strong>미세 색 차이 찾기:</strong> HSL 색 공간 명도 편차(Δ)를 점진적으로 좁혀 시각
                    변별력을 테스트합니다.
                  </li>
                  <li>
                    <strong>5.00초 시간 감각:</strong> 2초 이후 블라인드 상태에서 내부 시간 지각 오차를
                    밀리초 단위로 측정합니다.
                  </li>
                  <li>
                    <strong>뇌지컬 스트룹:</strong> 전두엽의 자동 읽기 억제 능력을 측정하며, 12점 이후
                    버튼이 재배치되는 오버드라이브 모드가 발동됩니다.
                  </li>
                </ul>
              </div>
              <p className="text-slate-400">
                ※ 본 서비스의 티어 및 상위 %는 일반적인 성인 인지·반응 통계를 기반으로 산출된 재미용 지표이며,
                의학적 진단 목적이 아닙니다.
              </p>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h3 className="text-base font-extrabold text-white">개인정보처리방침</h3>
              <p>
                SPEC LAB(이하 &quot;서비스&quot;)은 이용자의 개인정보를 소중히 여기며, 관련 법령을 준수합니다.
              </p>
              <div className="space-y-2.5">
                <div>
                  <h4 className="font-bold text-white">1. 수집하는 개인정보 항목 및 저장 방식</h4>
                  <p className="mt-1">
                    본 서비스는 회원가입을 요구하지 않으며, 이름·이메일·전화번호 등 개인식별정보를 서버에
                    수집·저장하지 않습니다. 입력한 닉네임과 측정 최고 기록, 효과음 설정은 오직 이용자 기기의
                    브라우저 저장소(<code>localStorage</code>)에만 저장되며 언제든 초기화할 수 있습니다.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">2. 도전장 링크 공유</h4>
                  <p className="mt-1">
                    이용자가 직접 &quot;도전장 공유&quot;를 선택할 경우, 입력한 닉네임과 측정 기록만 URL
                    파라미터에 인코딩되어 링크 형태로 생성됩니다.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">3. 쿠키 및 제3자 광고·분석 서비스</h4>
                  <p className="mt-1">
                    서비스 개선 및 무료 운영을 위해 Google Analytics(GA4), Vercel Analytics 및 Google
                    AdSense, 카카오 애드핏 등 제3자 광고 네트워크가 연동될 수 있습니다. 제3자 광고 사업자는
                    이용자의 관심사에 맞는 광고를 제공하기 위해 쿠키(Cookie)를 사용할 수 있으며, 이용자는
                    브라우저 설정 또는 Google 광고 설정 페이지에서 맞춤형 광고를 거부할 수 있습니다.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">4. 시행일</h4>
                  <p className="mt-1">본 방침은 2026년 12월 14일부터 적용됩니다.</p>
                </div>
              </div>
            </>
          )}

          {tab === 'terms' && (
            <>
              <h3 className="text-base font-extrabold text-white">이용약관</h3>
              <div className="space-y-2.5">
                <div>
                  <h4 className="font-bold text-white">1. 목적</h4>
                  <p className="mt-1">
                    본 약관은 SPEC LAB이 제공하는 웹 기반 인지·반응 미니 테스트 서비스의 이용 조건과 절차를
                    규정합니다.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">2. 서비스 이용 및 책임 제한</h4>
                  <p className="mt-1">
                    측정 결과는 사용 기기(모니터 주사율, 터치 샘플링 레이트, 브라우저 상태)에 따라 오차가
                    발생할 수 있습니다. 본 서비스는 오락 및 자기 측정 참고용으로 제공되며, 결과의 의학적·공식적
                    정확성을 보증하지 않습니다.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-white">3. 지식재산권</h4>
                  <p className="mt-1">
                    이용자는 발급받은 결과 카드 이미지 및 도전장 링크를 SNS, 커뮤니티, 메신저 등에 자유롭게
                    공유할 수 있습니다.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
