export function buildRentSchedule(
    moveIn,
    durationMonths,
    monthlyRent,
    maintenance = 0
) {

    const start = new Date(`${moveIn}T00:00:00Z`);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(moveIn) ||
        Number.isNaN(start.getTime()) ||
        start.toISOString().slice(0, 10) !== moveIn
    ) {
        throw new Error('Invalid move-in date');
    }

    if (
        !Number.isInteger(durationMonths) ||
        durationMonths < 1 ||
        durationMonths > 36
    ) {
        throw new Error('Invalid rental duration');
    }

    const amount = Math.round(
        (monthlyRent + maintenance) * 100
    );

    if (
        monthlyRent <= 0 ||
        maintenance < 0 ||
        !Number.isSafeInteger(amount) ||
        amount <= 0
    ) {
        throw new Error('Invalid rent amount');
    }

    const schedule = [];

    for (let i = 0; i < durationMonths; i++) {

        const year = start.getUTCFullYear();
        const month = start.getUTCMonth() + i;
        const day = start.getUTCDate();

        const lastDay = new Date(
            Date.UTC(year, month + 1, 0)
        ).getUTCDate();

        const dueDate = new Date(
            Date.UTC(
                year,
                month,
                Math.min(day, lastDay)
            )
        );

        schedule.push({
            period_index: i,
            due_date: dueDate.toISOString().slice(0, 10),
            amount_paise: amount
        });
    }

    return schedule;
}