use anchor_lang::prelude::*;
use crate::error::BlockinityError;
use crate::state::{Credential, IssuerAuthority, STATUS_REVOKED};

#[derive(Accounts)]
pub struct RevokeCredential<'info> {
    #[account(
        mut,
        constraint = credential.issuer == authority.key() @ BlockinityError::Unauthorized,
        constraint = credential.status != STATUS_REVOKED @ BlockinityError::AlreadyRevoked,
    )]
    pub credential: Account<'info, Credential>,

    #[account(
        seeds = [b"issuer", authority.key().as_ref()],
        bump = issuer_authority.bump,
        has_one = authority,
    )]
    pub issuer_authority: Account<'info, IssuerAuthority>,

    pub authority: Signer<'info>,
}

pub fn handler(ctx: Context<RevokeCredential>) -> Result<()> {
    let credential = &mut ctx.accounts.credential;
    credential.status = STATUS_REVOKED;

    msg!(
        "Credential revoked: type={}, wallet={}",
        credential.credential_type,
        credential.wallet
    );
    Ok(())
}
