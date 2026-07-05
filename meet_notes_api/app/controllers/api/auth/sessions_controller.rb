module Api
  module Auth
    class SessionsController < BaseController
      before_action :authenticate_user!, only: :destroy

      def create
        email = login_params[:email].to_s.downcase.strip
        user = User.find_by(email: email)

        if user&.authenticate(login_params[:password])
          render json: auth_response(user), status: :ok
        else
          render_error("Invalid email or password", status: :unauthorized)
        end
      end

      def destroy
        render json: { ok: true }, status: :ok
      end

      private

      def login_params
        params.permit(:email, :password)
      end
    end
  end
end
