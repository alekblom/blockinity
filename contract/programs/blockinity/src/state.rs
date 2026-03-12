use anchor_lang::prelude::*;

// Credential type constants (matching Sui Move contract)
pub const WALLET_OWNERSHIP: u8 = 0;
pub const X_FOLLOWERS: u8 = 1;
pub const X_ACCOUNT_AGE: u8 = 2;
pub const GITHUB_REPOS: u8 = 3;
pub const GITHUB_CONTRIBUTIONS: u8 = 4;
pub const WEBSITE_TRAFFIC: u8 = 5;
pub const DISCORD_MEMBER: u8 = 6;
pub const MANUAL_REVIEW: u8 = 7;
pub const MAX_CREDENTIAL_TYPE: u8 = 7;

// Status constants
pub const STATUS_VERIFIED: u8 = 0;
pub const STATUS_REVOKED: u8 = 1;

#[account]
#[derive(InitSpace)]
pub struct IssuerAuthority {
    pub authority: Pubkey,
    pub bump: u8,
    pub credentials_issued: u64,
    pub created_at: i64,
}

#[account]
#[derive(InitSpace)]
pub struct Credential {
    pub wallet: Pubkey,
    pub issuer: Pubkey,
    pub credential_type: u8,
    pub status: u8,
    pub threshold: u64,
    pub value: u64,
    pub verified_at: i64,
    pub expires_at: i64,
    pub bump: u8,
    #[max_len(128)]
    pub metadata: Vec<u8>,
}
