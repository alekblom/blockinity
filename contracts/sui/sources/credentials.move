module blockinity::credentials {
    use sui::event;

    // ===== Error codes =====
    const EUnauthorized: u64 = 0;
    const EAlreadyRevoked: u64 = 1;
    const EInvalidCredentialType: u64 = 2;
    const EExpired: u64 = 3;

    // Credential type constants
    const WALLET_OWNERSHIP: u8 = 0;
    const X_FOLLOWERS: u8 = 1;
    const X_ACCOUNT_AGE: u8 = 2;
    const GITHUB_REPOS: u8 = 3;
    const GITHUB_CONTRIBUTIONS: u8 = 4;
    const WEBSITE_TRAFFIC: u8 = 5;
    const DISCORD_MEMBER: u8 = 6;
    const MANUAL_REVIEW: u8 = 7;

    const STATUS_VERIFIED: u8 = 0;
    const STATUS_REVOKED: u8 = 1;

    // ===== Objects =====

    /// Authority capability for issuing credentials.
    public struct IssuerCap has key, store {
        id: UID,
        issuer: address,
    }

    /// An on-chain credential attestation owned by the wallet holder.
    public struct Credential has key, store {
        id: UID,
        wallet: address,
        credential_type: u8,
        status: u8,
        threshold: u64,
        value: u64,
        verified_at: u64,
        expires_at: u64, // 0 = never expires
        issuer: address,
        metadata: vector<u8>,
    }

    // ===== Events =====

    public struct CredentialCreated has copy, drop {
        credential_id: address,
        wallet: address,
        credential_type: u8,
        issuer: address,
    }

    public struct CredentialRevoked has copy, drop {
        credential_id: address,
        wallet: address,
        credential_type: u8,
    }

    // ===== Entry functions =====

    /// Create an issuer authority.
    entry fun create_issuer(ctx: &mut TxContext) {
        let sender = tx_context::sender(ctx);
        let cap = IssuerCap {
            id: object::new(ctx),
            issuer: sender,
        };
        transfer::transfer(cap, sender);
    }

    /// Self-attest wallet ownership by signing a transaction.
    entry fun verify_wallet_ownership(
        ctx: &mut TxContext,
    ) {
        let wallet = tx_context::sender(ctx);
        let credential = Credential {
            id: object::new(ctx),
            wallet,
            credential_type: WALLET_OWNERSHIP,
            status: STATUS_VERIFIED,
            threshold: 0,
            value: 1,
            verified_at: tx_context::epoch(ctx),
            expires_at: 0,
            issuer: wallet, // self-attested
            metadata: b"wallet_ownership",
        };

        let credential_id = object::uid_to_address(&credential.id);

        event::emit(CredentialCreated {
            credential_id,
            wallet,
            credential_type: WALLET_OWNERSHIP,
            issuer: wallet,
        });

        transfer::transfer(credential, wallet);
    }

    /// Issue a credential by an authorized issuer.
    entry fun issue_credential(
        cap: &IssuerCap,
        wallet: address,
        credential_type: u8,
        threshold: u64,
        value: u64,
        expires_at: u64,
        metadata: vector<u8>,
        ctx: &mut TxContext,
    ) {
        assert!(credential_type <= MANUAL_REVIEW, EInvalidCredentialType);

        let issuer = cap.issuer;
        let credential = Credential {
            id: object::new(ctx),
            wallet,
            credential_type,
            status: STATUS_VERIFIED,
            threshold,
            value,
            verified_at: tx_context::epoch(ctx),
            expires_at,
            issuer,
            metadata,
        };

        let credential_id = object::uid_to_address(&credential.id);

        event::emit(CredentialCreated {
            credential_id,
            wallet,
            credential_type,
            issuer,
        });

        transfer::transfer(credential, wallet);
    }

    /// Revoke a credential. Only the original issuer can revoke.
    entry fun revoke_credential(
        cap: &IssuerCap,
        credential: &mut Credential,
    ) {
        assert!(cap.issuer == credential.issuer, EUnauthorized);
        assert!(credential.status != STATUS_REVOKED, EAlreadyRevoked);

        credential.status = STATUS_REVOKED;

        event::emit(CredentialRevoked {
            credential_id: object::uid_to_address(&credential.id),
            wallet: credential.wallet,
            credential_type: credential.credential_type,
        });
    }

    // ===== View functions =====

    public fun get_wallet(credential: &Credential): address { credential.wallet }
    public fun get_credential_type(credential: &Credential): u8 { credential.credential_type }
    public fun get_status(credential: &Credential): u8 { credential.status }
    public fun get_value(credential: &Credential): u64 { credential.value }
    public fun get_threshold(credential: &Credential): u64 { credential.threshold }
    public fun is_verified(credential: &Credential): bool { credential.status == STATUS_VERIFIED }
    public fun get_issuer_address(cap: &IssuerCap): address { cap.issuer }

    // ===== Tests =====

    #[test_only]
    use sui::test_scenario;

    #[test]
    fun test_verify_wallet_ownership() {
        let wallet = @0xA;
        let mut scenario = test_scenario::begin(wallet);

        {
            let ctx = test_scenario::ctx(&mut scenario);
            verify_wallet_ownership(ctx);
        };

        test_scenario::next_tx(&mut scenario, wallet);
        {
            let credential = test_scenario::take_from_sender<Credential>(&scenario);
            assert!(get_wallet(&credential) == wallet);
            assert!(get_credential_type(&credential) == WALLET_OWNERSHIP);
            assert!(is_verified(&credential));
            assert!(get_value(&credential) == 1);
            test_scenario::return_to_sender(&scenario, credential);
        };

        test_scenario::end(scenario);
    }

    #[test]
    fun test_issue_credential() {
        let issuer_addr = @0xA;
        let wallet = @0xB;
        let mut scenario = test_scenario::begin(issuer_addr);

        // Create issuer
        {
            let ctx = test_scenario::ctx(&mut scenario);
            create_issuer(ctx);
        };

        // Issue credential
        test_scenario::next_tx(&mut scenario, issuer_addr);
        {
            let cap = test_scenario::take_from_sender<IssuerCap>(&scenario);
            let ctx = test_scenario::ctx(&mut scenario);
            issue_credential(
                &cap,
                wallet,
                X_FOLLOWERS,
                1000,    // threshold: 1000 followers
                5000,    // actual value: 5000 followers
                0,       // never expires
                b"x_handle:@test",
                ctx,
            );
            test_scenario::return_to_sender(&scenario, cap);
        };

        // Verify credential was created and sent to wallet
        test_scenario::next_tx(&mut scenario, wallet);
        {
            let credential = test_scenario::take_from_sender<Credential>(&scenario);
            assert!(get_wallet(&credential) == wallet);
            assert!(get_credential_type(&credential) == X_FOLLOWERS);
            assert!(is_verified(&credential));
            assert!(get_value(&credential) == 5000);
            assert!(get_threshold(&credential) == 1000);
            test_scenario::return_to_sender(&scenario, credential);
        };

        test_scenario::end(scenario);
    }

    #[test]
    fun test_revoke_credential() {
        let issuer_addr = @0xA;
        let wallet = @0xB;
        let mut scenario = test_scenario::begin(issuer_addr);

        {
            let ctx = test_scenario::ctx(&mut scenario);
            create_issuer(ctx);
        };

        test_scenario::next_tx(&mut scenario, issuer_addr);
        {
            let cap = test_scenario::take_from_sender<IssuerCap>(&scenario);
            let ctx = test_scenario::ctx(&mut scenario);
            issue_credential(&cap, wallet, GITHUB_REPOS, 10, 25, 0, b"github", ctx);
            test_scenario::return_to_sender(&scenario, cap);
        };

        // Wallet transfers credential back for revocation (in real app, issuer needs access)
        test_scenario::next_tx(&mut scenario, wallet);
        {
            let credential = test_scenario::take_from_sender<Credential>(&scenario);
            transfer::public_transfer(credential, issuer_addr);
        };

        test_scenario::next_tx(&mut scenario, issuer_addr);
        {
            let cap = test_scenario::take_from_sender<IssuerCap>(&scenario);
            let mut credential = test_scenario::take_from_sender<Credential>(&scenario);
            revoke_credential(&cap, &mut credential);
            assert!(!is_verified(&credential));
            assert!(get_status(&credential) == STATUS_REVOKED);
            test_scenario::return_to_sender(&scenario, cap);
            test_scenario::return_to_sender(&scenario, credential);
        };

        test_scenario::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = EUnauthorized)]
    fun test_unauthorized_revoke() {
        let issuer_addr = @0xA;
        let bad_actor = @0xC;
        let wallet = @0xB;
        let mut scenario = test_scenario::begin(issuer_addr);

        // Issuer A creates cap and issues credential
        {
            let ctx = test_scenario::ctx(&mut scenario);
            create_issuer(ctx);
        };
        test_scenario::next_tx(&mut scenario, issuer_addr);
        {
            let cap = test_scenario::take_from_sender<IssuerCap>(&scenario);
            let ctx = test_scenario::ctx(&mut scenario);
            issue_credential(&cap, wallet, X_FOLLOWERS, 100, 200, 0, b"", ctx);
            test_scenario::return_to_sender(&scenario, cap);
        };

        // Bad actor creates their own cap
        test_scenario::next_tx(&mut scenario, bad_actor);
        {
            let ctx = test_scenario::ctx(&mut scenario);
            create_issuer(ctx);
        };

        // Wallet transfers credential to bad actor for attempted revocation
        test_scenario::next_tx(&mut scenario, wallet);
        {
            let credential = test_scenario::take_from_sender<Credential>(&scenario);
            transfer::public_transfer(credential, bad_actor);
        };

        // Bad actor tries to revoke with wrong cap — should fail
        test_scenario::next_tx(&mut scenario, bad_actor);
        {
            let cap = test_scenario::take_from_sender<IssuerCap>(&scenario);
            let mut credential = test_scenario::take_from_sender<Credential>(&scenario);
            revoke_credential(&cap, &mut credential);
            test_scenario::return_to_sender(&scenario, cap);
            test_scenario::return_to_sender(&scenario, credential);
        };

        test_scenario::end(scenario);
    }
}
