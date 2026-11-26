-- Distingue suscripciones de pagos periódicos y marca importes estimados.
-- Las filas existentes pasan a ser suscripciones de importe exacto.

CREATE TYPE "SubscriptionKind" AS ENUM ('subscription', 'recurring');

ALTER TABLE "Subscription"
    ADD COLUMN "kind" "SubscriptionKind" NOT NULL DEFAULT 'subscription',
    ADD COLUMN "estimated" BOOLEAN NOT NULL DEFAULT false;
