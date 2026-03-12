use anchor_lang::prelude::*;

#[error_code]
pub enum BlockinityError {
    #[msg("Invalid credential type")]
    InvalidCredentialType,

    #[msg("Credential already revoked")]
    AlreadyRevoked,

    #[msg("Unauthorized")]
    Unauthorized,

    #[msg("Value below threshold")]
    BelowThreshold,

    #[msg("Metadata too long")]
    MetadataTooLong,

    #[msg("Arithmetic overflow")]
    ArithmeticOverflow,

    #[msg("Wallet ownership is self-attest only")]
    WalletOwnershipSelfAttestOnly,
}
