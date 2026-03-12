use anchor_lang::prelude::*;
use crate::error::BlockinityError;
use crate::state::Credential;

#[derive(Accounts)]
pub struct CloseCredential<'info> {
    #[account(
        mut,
        constraint = closer.key() == credential.wallet || closer.key() == credential.issuer @ BlockinityError::Unauthorized,
        close = closer,
    )]
    pub credential: Account<'info, Credential>,

    #[account(mut)]
    pub closer: Signer<'info>,
}

pub fn handler(ctx: Context<CloseCredential>) -> Result<()> {
    msg!(
        "Credential closed: type={}, wallet={}, by={}",
        ctx.accounts.credential.credential_type,
        ctx.accounts.credential.wallet,
        ctx.accounts.closer.key()
    );
    Ok(())
}
