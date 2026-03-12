use anchor_lang::prelude::*;
use crate::state::{Credential, WALLET_OWNERSHIP, STATUS_VERIFIED};

#[derive(Accounts)]
pub struct VerifyWalletOwnership<'info> {
    #[account(
        init,
        payer = wallet,
        space = 8 + Credential::INIT_SPACE,
        seeds = [b"credential", wallet.key().as_ref(), &[WALLET_OWNERSHIP]],
        bump,
    )]
    pub credential: Account<'info, Credential>,

    #[account(mut)]
    pub wallet: Signer<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<VerifyWalletOwnership>) -> Result<()> {
    let credential = &mut ctx.accounts.credential;
    let wallet_key = ctx.accounts.wallet.key();

    credential.wallet = wallet_key;
    credential.issuer = wallet_key;
    credential.credential_type = WALLET_OWNERSHIP;
    credential.status = STATUS_VERIFIED;
    credential.threshold = 0;
    credential.value = 1;
    credential.expires_at = 0;
    credential.bump = ctx.bumps.credential;
    credential.metadata = b"wallet_ownership".to_vec();

    let clock = Clock::get()?;
    credential.verified_at = clock.unix_timestamp;

    msg!("Wallet ownership verified: {}", wallet_key);
    Ok(())
}
