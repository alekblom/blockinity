use anchor_lang::prelude::*;

pub mod error;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("BLKiNTYxxx1111111111111111111111111111111111");

#[program]
pub mod blockinity {
    use super::*;

    pub fn create_issuer(ctx: Context<CreateIssuer>) -> Result<()> {
        instructions::create_issuer::handler(ctx)
    }

    pub fn verify_wallet_ownership(ctx: Context<VerifyWalletOwnership>) -> Result<()> {
        instructions::verify_wallet_ownership::handler(ctx)
    }

    pub fn issue_credential(
        ctx: Context<IssueCredential>,
        credential_type: u8,
        threshold: u64,
        value: u64,
        expires_at: i64,
        metadata: Vec<u8>,
    ) -> Result<()> {
        instructions::issue_credential::handler(ctx, credential_type, threshold, value, expires_at, metadata)
    }

    pub fn revoke_credential(ctx: Context<RevokeCredential>) -> Result<()> {
        instructions::revoke_credential::handler(ctx)
    }

    pub fn close_credential(ctx: Context<CloseCredential>) -> Result<()> {
        instructions::close_credential::handler(ctx)
    }
}
