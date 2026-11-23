import { createFileRoute } from '@tanstack/react-router'
import { Mail, Phone, CreditCard } from 'lucide-react'

export const Route = createFileRoute('/donate')({
  component: Donate,
})

function Donate() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-9 pb-12 text-center">
        <h1 className="display-title text-4xl sm:text-5xl font-bold text-sea-ink mb-6">
          Now more than ever independent media needs your support
        </h1>
      </div>

      {/* Joseph's  Section */}
      <div className="relative bg-chip-bg border border-border rounded-3xl p-8 sm:p-10 mb-14 shadow-sm overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-[2rem] z-0" />

        <div className="relative z-10 grid md:grid-cols-2 gap-8 text-sea-ink-soft leading-relaxed text-lg">
          <div className="space-y-4">
            <p>
              Common Ground has served health, peace and justice since 1982. In
              37 years, we have distributed millions of free copies. Now, we are
              asking you to help the magazine you love so we can continue to
              educate, empower and inspire more people.
            </p>
            <p>
              We face massive issues from climate change, pipelines, 5G, toxic
              fish farms, LNG, environmental destruction, GMOs, homelessness,
              corruption, cronyism, an undemocratic, colonial FPTP electoral
              system, lack of reconciliation, monopolies, corporate bullying,
              inequality, human rights abuse, post-truth media, threats of war,
              big pharma… and that’s just a starter list. We will not run out of
              material anytime soon.
            </p>
          </div>
          <div className="space-y-4">
            <p>
              Common Ground has informed people for over three decades. And we
              need to do more to push back against the problems and develop
              solutions. But we need your help to accomplish the tasks before
              us.
            </p>
            <p>
              Your financial support will enable Common Ground to educate and
              inspire to make our city, province, country, and the world a
              safer, more intelligent place to live. Your dollars help reach
              more people.
            </p>
            <div className="pt-6 font-medium text-sea-ink italic">
              <p>Joseph Roberts</p>
              <p>Common Ground</p>
              <p>Publisher & founder (est.1982)</p>
            </div>
          </div>
        </div>
      </div>

      {/*  Payment Methods Section */}
      <div className="border-t border-border pt-12">
        <h2 className="font-sans text-2xl font-bold text-center text-sea-ink mb-10">
          How to Contribute
        </h2>

        <div className="grid sm:grid-cols-3 gap-6">
          {/* E-Transfer */}
          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <CreditCard className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2">
                E-Transfer
              </p>
              <p className="text-sm text-sea-ink-soft mb-4">
                Send your donation directly via Interac E-transfer.
              </p>
            </div>
            <a
              href="mailto:joseph@commonground.ca"
              className="relative z-10 mt-auto w-full h-10 flex items-center justify-center rounded-xl border border-border text-sea-ink font-semibold hover:bg-link-bg-hover transition"
            >
              joseph@commonground.ca
            </a>
          </div>

          {/* Phone / Credit Card */}
          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <Phone className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2">
                By Phone
              </p>
              <p className="text-sm text-sea-ink-soft mb-4">
                Call us to gift directly with your credit card.
              </p>
            </div>
            <a
              href="tel:604-733-2215"
              className="relative z-10 mt-auto w-full h-10 flex items-center justify-center rounded-xl border border-border text-sea-ink font-semibold hover:bg-link-bg-hover transition"
            >
              672 762-5432
            </a>
          </div>

          {/* Mail in Cheque */}
          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <Mail className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2">
                By Mail
              </p>
              <p className="text-sm text-sea-ink-soft mb-2">
                Make cheques payable to Common Ground.
              </p>
            </div>
            <div className="relative z-10 mt-auto text-sm text-sea-ink-soft bg-white p-3 rounded-lg border border-border w-full">
              3152 West 8th Ave
              <br />
              Vancouver, BC
              <br />
              V6K 2C3
            </div>
          </div>
        </div>

        <p className="text-center text-sea-ink font-medium mt-10">
          Thank you for your continued encouragement, inspiration and heartfelt
          support.
        </p>
      </div>
    </div>
  )
}
