// Decimal-safe money helpers.
//
// All financial arithmetic is performed on integer minor units (paise)
// using BigInt. Values are persisted as Postgres numeric strings; no
// JavaScript floating-point arithmetic is used for money.

const MONEY_PATTERN = /^-?\d{1,12}(\.\d{1,2})?$/;

export function parseMoneyToMinorUnits(
    value: unknown,
    options: { allowNegative?: boolean } = {}
): bigint | null {
    if (typeof value !== "string" && typeof value !== "number") {
        return null;
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
        return null;
    }

    const text = String(value).trim();

    if (!MONEY_PATTERN.test(text)) {
        return null;
    }

    const negative = text.startsWith("-");

    if (negative && !options.allowNegative) {
        return null;
    }

    const unsigned = negative ? text.slice(1) : text;
    const [wholePart, fractionPart = ""] = unsigned.split(".");
    const fraction = (fractionPart + "00").slice(0, 2);
    const minor = BigInt(wholePart) * 100n + BigInt(fraction);

    return negative ? -minor : minor;
}

export function minorUnitsToDecimalString(minor: bigint): string {
    const negative = minor < 0n;
    const absolute = negative ? -minor : minor;
    const whole = absolute / 100n;
    const fraction = (absolute % 100n).toString().padStart(2, "0");

    return `${negative ? "-" : ""}${whole}.${fraction}`;
}

export function sumMinorUnits(values: readonly bigint[]): bigint {
    return values.reduce((total, value) => total + value, 0n);
}

export type JournalBalance = {
    totalDebitMinor: bigint;
    totalCreditMinor: bigint;
    balanced: boolean;
};

export function checkJournalBalance(
    debitMinor: readonly bigint[],
    creditMinor: readonly bigint[]
): JournalBalance {
    const totalDebitMinor = sumMinorUnits(debitMinor);
    const totalCreditMinor = sumMinorUnits(creditMinor);

    return {
        totalDebitMinor,
        totalCreditMinor,
        balanced:
            totalDebitMinor === totalCreditMinor &&
            totalDebitMinor > 0n,
    };
}