use anchor_lang::prelude::*;
use crate::state::IssuerAuthority;

#[derive(Accounts)]
pub struct CreateIssuer<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + IssuerAuthority::INIT_SPACE,
        seeds = [b"issuer", authority.key().as_ref()],
        bump,
    )]
    pub issuer_authority: Account<'info, IssuerAuthority>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<CreateIssuer>) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer_authority;
    issuer.authority = ctx.accounts.authority.key();
    issuer.bump = ctx.bumps.issuer_authority;
    issuer.credentials_issued = 0;

    let clock = Clock::get()?;
    issuer.created_at = clock.unix_timestamp;

    msg!("Issuer authority created: {}", ctx.accounts.authority.key());
    Ok(())
}
