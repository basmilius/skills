import { Card, Code, Details, Figure, Figures, Finding, Findings, Intro, Lead, Report, Section, Status, Step, Steps } from 'html-report';

export default (
    <Report
        title="Audit: where the booking app loses reservations"
        kind="Audit"
        model="Claude Opus 5.6"
        lang="en"
        meta="December 27, 2026 · main @ 7c1e9d2"
        brand={{ name: 'Harbor', color: '#0f766e', icon: 'sailboat' }}
    >
        <Lead>
            <p>Two bugs cost real reservations: a berth can be booked twice, and a failed payment keeps the berth taken. Both are small changes. Fix them before the spring season opens.</p>
        </Lead>
        <Figures>
            <Figure value="7" label="findings" />
            <Figure value="2" label="lose reservations" />
            <Figure value="5" label="take a few hours" />
        </Figures>

        <Section title="Findings">
            <Intro>Highest value first, then the least work. Value runs from 1 to 5. S is a few hours, M a day, L several days.</Intro>
            <Findings>
                <Finding
                    title="Two guests can book the same berth"
                    value={5}
                    effort="S"
                    end={<Status tone="ok">Reproduced</Status>}
                    fix="Add a unique index on berth and night, and show the guest the next free berth when it rejects."
                    where={['src/booking/reserve.ts:48', 'migrations/0031_bookings.sql']}
                >
                    The check for a free berth and the insert run in separate transactions. Ten parallel requests gave three bookings for one night.
                    <Details title="The check and the insert">
                        <Code file="src/booking/reserve.ts" start={48} highlight={[48, 54]}>{`
const taken = await db.bookings.find({ berth, night });

if (taken !== null) {
    throw new BerthTakenError(berth);
}

await db.bookings.insert({ berth, night, guest });
`}</Code>
                    </Details>
                </Finding>
                <Finding
                    title="A failed payment keeps the berth taken"
                    value={5}
                    effort="M"
                    end={<Status tone="ok">Reproduced</Status>}
                    fix="Release the berth when the payment fails or after fifteen minutes without an answer."
                    where={['src/payments/webhook.ts:112', 'src/booking/release.ts']}
                >
                    The webhook handles only a successful payment. Last month 23 berths stayed empty while the app showed them as booked.
                </Finding>
                <Finding title="The calendar loads every booking since 2019" value={3} effort="S" fix="Ask for the visible month only." where="src/calendar/useBookings.ts:21">
                    Opening the calendar takes 3.4 seconds and transfers 6 MB. Each season adds to it.
                </Finding>
                <Finding
                    title="Changing the dates loses the electricity option"
                    value={4}
                    effort="S"
                    end={<Status tone="ok">Reproduced</Status>}
                    fix="Copy the options along with the dates."
                    where="src/booking/change.ts:77"
                >
                    The guest pays for power and arrives at a berth without it.
                </Finding>
                <Finding title="Prices are calculated in two places" value={3} effort="L" fix="Let the server calculate, and have the app show the result." where={['app/price.ts', 'src/pricing/rates.ts']}>
                    The app and the server round differently. Eleven invoices were off by one cent.
                </Finding>
            </Findings>
            <Details title="2 smaller findings">
                <Findings>
                    <Finding title="The date picker starts on Sunday" value={1} effort="S" where="app/DatePicker.tsx:15">
                        Dutch guests expect Monday.
                    </Finding>
                    <Finding title="Confirmation emails have no plain text version" value={2} effort="S" where="src/mail/confirm.ts:9">
                        Some mail filters mark them as spam. Not verified against a real mailbox.
                    </Finding>
                </Findings>
            </Details>
            <Card title="Decision needed: hold a berth for fifteen minutes or thirty?">
                <p>Fifteen frees berths sooner on a busy day. Thirty leaves room for a bank app that needs a second attempt. The advice is fifteen.</p>
            </Card>
        </Section>

        <Section title="Order of work">
            <Steps>
                <Step title="Unique index on berth and night." done="ten parallel requests give one booking." />
                <Step title="Release the berth after a failed payment." done="the berth is free again within a minute of the webhook." />
                <Step title="Keep the options when dates change." done="the invoice and the berth list both show electricity." />
            </Steps>
        </Section>
    </Report>
);
